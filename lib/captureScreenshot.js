// lib/captureScreenshot.js
//
// Server-only. Takes a screenshot of a public web page with headless Chromium
// and returns it as a WebP image buffer. This is what gives every project a
// real preview even when its site has no og:image. No third-party service,
// API key or quota is involved.
//
// Where the browser comes from:
//   - On Vercel (or any AWS Lambda style host): @sparticuz/chromium, a Chromium
//     build made for serverless. Its version must match puppeteer-core's
//     (see package.json: puppeteer-core 26.0.0 <-> @sparticuz/chromium 158.0.1).
//   - On your own computer: the Chrome or Edge you already have installed. Set
//     CHROME_PATH in .env if it is somewhere unusual.
//
// Safety: the page is untrusted. Every request the browser makes (the page
// itself, redirects, images, scripts, fetch() calls from the page's own
// JavaScript) is checked with assertPublicHttpUrl(), so a hostile page cannot
// use our server to reach localhost, a private network or a cloud metadata
// address. Only http(s) on ports 80/443 is allowed, media is not downloaded,
// and the whole capture is killed after OVERALL_TIMEOUT_MS.
import fs from "node:fs";
import puppeteer from "puppeteer-core";
import { assertPublicHttpUrl } from "@/lib/safeUrl";

// ── Tunables ────────────────────────────────────────────────────────────────
const VIEWPORT = { width: 1280, height: 720, deviceScaleFactor: 1 };
const NAV_TIMEOUT_MS = 15000;
const NETWORK_IDLE_MS = 800; // how long the network must be quiet...
const NETWORK_IDLE_MAX_MS = 6000; // ...but never wait longer than this
const SETTLE_MS = 1500; // let entrance animations finish
const OVERALL_TIMEOUT_MS = 40000;
const WEBP_QUALITY = 80;
// A page that is one flat colour compresses to about 1-2 KB. Anything this
// small is treated as "nothing rendered" instead of being cached as a preview.
const MIN_IMAGE_BYTES = 2500;
// One browser at a time per server instance (Chromium is memory hungry); a few
// more may wait in line, beyond that we say "busy" and let the caller retry.
const MAX_WAITING = 4;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ── Finding a browser ───────────────────────────────────────────────────────
const isServerless = () =>
  Boolean(
    process.env.AWS_EXECUTION_ENV ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.VERCEL,
  );

function findLocalChrome() {
  const env = process.env;
  const candidates = [
    env.CHROME_PATH,
    // Windows
    env.PROGRAMFILES &&
      `${env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
    env["PROGRAMFILES(X86)"] &&
      `${env["PROGRAMFILES(X86)"]}\\Google\\Chrome\\Application\\chrome.exe`,
    env.LOCALAPPDATA &&
      `${env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    env["PROGRAMFILES(X86)"] &&
      `${env["PROGRAMFILES(X86)"]}\\Microsoft\\Edge\\Application\\msedge.exe`,
    env.PROGRAMFILES &&
      `${env.PROGRAMFILES}\\Microsoft\\Edge\\Application\\msedge.exe`,
    // macOS
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    // Linux
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

export async function launchBrowser() {
  if (isServerless()) {
    // Loaded only here, so a local dev machine never has to load it.
    const { default: chromium } = await import("@sparticuz/chromium");
    chromium.setGraphicsMode = false; // no WebGL: faster, lighter start
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({
        args: chromium.args,
        headless: "shell",
      }),
      defaultViewport: VIEWPORT,
      executablePath: await chromium.executablePath(),
      headless: "shell",
    });
  }

  const executablePath = findLocalChrome();
  if (!executablePath) {
    throw new Error(
      "No Chrome or Edge found for local screenshots. Install Chrome, or set CHROME_PATH in .env to its full path.",
    );
  }
  return puppeteer.launch({
    executablePath,
    headless: true,
    defaultViewport: VIEWPORT,
    args: ["--hide-scrollbars", "--mute-audio", "--disable-gpu"],
  });
}

// ── Guarding every request the page makes ───────────────────────────────────
// One verdict per host:port, so a page with 80 requests to one CDN does the
// DNS check once.
export async function installGuards(page) {
  const verdicts = new Map();
  const isPublic = (url) => {
    const key = `${url.protocol}//${url.host}`;
    if (!verdicts.has(key)) {
      verdicts.set(
        key,
        assertPublicHttpUrl(url.href).then(
          () => true,
          () => false,
        ),
      );
    }
    return verdicts.get(key);
  };

  await page.setRequestInterception(true);
  page.on("request", async (request) => {
    if (request.isInterceptResolutionHandled()) return;
    try {
      const url = new URL(request.url());
      // Inline content the page itself carries.
      if (
        url.protocol === "data:" ||
        url.protocol === "blob:" ||
        url.protocol === "about:"
      ) {
        return request.continue();
      }
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return request.abort("blockedbyclient");
      }
      if (request.resourceType() === "media")
        return request.abort("blockedbyclient");
      if (await isPublic(url)) return request.continue();
      return request.abort("blockedbyclient");
    } catch {
      // The request may already be gone (page closed); nothing to do.
      try {
        if (!request.isInterceptResolutionHandled())
          await request.abort("failed");
      } catch {}
    }
  });
  page.on("dialog", (dialog) => dialog.dismiss().catch(() => {}));
}

// ── One capture ─────────────────────────────────────────────────────────────
// `url` must already have passed assertPublicHttpUrl().
export async function captureWithBrowser(url) {
  const browser = await launchBrowser();
  // If anything hangs, kill the browser process outright.
  const killer = setTimeout(() => {
    try {
      browser.process()?.kill("SIGKILL");
    } catch {}
  }, OVERALL_TIMEOUT_MS);

  try {
    const page = await browser.newPage();
    await page.setUserAgent(USER_AGENT);
    await installGuards(page);

    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: NAV_TIMEOUT_MS,
    });
    const status = response?.status() ?? 0;
    // Do not keep a picture of an error page.
    if (status >= 400) throw new Error(`site answered HTTP ${status}`);

    await page
      .waitForNetworkIdle({
        idleTime: NETWORK_IDLE_MS,
        timeout: NETWORK_IDLE_MAX_MS,
      })
      .catch(() => {}); // a page that never goes quiet is still fine to shoot
    await sleep(SETTLE_MS);

    const image = Buffer.from(
      await page.screenshot({ type: "webp", quality: WEBP_QUALITY }),
    );
    if (image.length < MIN_IMAGE_BYTES) throw new Error("page rendered blank");
    return image;
  } finally {
    clearTimeout(killer);
    await browser.close().catch(() => {});
  }
}

// ── Queue: one browser at a time per instance ───────────────────────────────
let tail = Promise.resolve();
let waiting = 0;

export function enqueue(task) {
  if (waiting >= MAX_WAITING) {
    const error = new Error("screenshot service is busy");
    error.code = "BUSY";
    throw error;
  }
  waiting++;
  const run = tail.then(task).finally(() => {
    waiting--;
  });
  tail = run.catch(() => {});
  return run;
}

/**
 * Screenshot of a public web page as a WebP Buffer (1280x720).
 * Throws if the URL is not public, the site errors, renders blank, or the
 * service is busy (error.code === "BUSY").
 */
export async function captureScreenshot(rawUrl) {
  const url = await assertPublicHttpUrl(rawUrl);
  return enqueue(() => captureWithBrowser(url.href));
}
