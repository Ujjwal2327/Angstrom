// lib/projectPreview.js
//
// Server-only. Works out which images each project card should try, once, on
// the server, and caches what it learns. Visitors' browsers never call a
// third-party service, and there is no API key or quota involved.
//
// For a project with a live URL, the card gets this list and uses the first
// image that loads:
//   1. The live site's own og:image (or twitter:image), fetched once here to
//      check it really loads. Free, instant, and usually the best picture.
//   2. A screenshot of the live site, taken by our own headless Chromium at
//      /api/project-preview (see app/api/project-preview/route.js). This is
//      what covers any site that has no OG image, whoever added it.
//   3. GitHub's repo card for code_url, so there is always something to show.
//
// Steps 2 and 3 cost this module nothing: it only builds their URLs. The
// screenshot is taken the first time a browser asks for it and is then cached
// by the CDN.
//
// Caching of the OG lookup: Redis, with a 15-minute in-memory copy per server
// instance (so a Redis outage does not turn every page view into a new
// lookup). A found image is kept for 24 hours, and so is "this site has no usable
// image". A lookup that merely FAILED (timeout, server error) is kept for only 30
// minutes, so one slow moment cannot hide a site's image for a day.
//
// Rendering never waits longer than RENDER_BUDGET_MS. A lookup still running
// then is finished in the background by after(), so the next view has it.
//
// Debugging: inspectProjectPreviews() powers GET /api/user/previews.
import { createHash } from "node:crypto";
import { after } from "next/server";
import { handleRedisOperation } from "@/lib/redis";
import { assertPublicHttpUrl } from "@/lib/safeUrl";

// ── Tunables ────────────────────────────────────────────────────────────────
const POSITIVE_TTL_SEC = 24 * 60 * 60; // found an image
const NEGATIVE_TTL_SEC = 24 * 60 * 60; // the site has no usable image (the screenshot covers it)
const TRANSIENT_TTL_SEC = 30 * 60; // the lookup itself failed (timeout, 5xx): try again soon
const MEMORY_TTL_MS = 15 * 60 * 1000;
const MEMORY_MAX_ENTRIES = 500;
const RENDER_BUDGET_MS = 800;
// Generous on purpose: sites on serverless hosting can take a few seconds to wake
// up, and rendering never waits for this anyway (see RENDER_BUDGET_MS).
const PAGE_FETCH_TIMEOUT_MS = 6000;
const IMAGE_CHECK_TIMEOUT_MS = 3000;
const MAX_HTML_BYTES = 512 * 1024;
const MAX_REDIRECTS = 5;
// Bump the version to throw away every cached preview at once.
const CACHE_PREFIX = "preview:v5:";
const USER_AGENT =
  "Mozilla/5.0 (compatible; AngstromPreviewBot/1.0; +https://angstrom.vercel.app)";

const clip = (text, max = 160) =>
  String(text).length > max ? `${String(text).slice(0, max)}…` : String(text);

// ── Cache ───────────────────────────────────────────────────────────────────
const memory = new Map(); // key -> { value, expires }
const inflight = new Map(); // key -> Promise, so one lookup serves everyone

function remember(key, value, ttlSec = 60) {
  memory.delete(key);
  memory.set(key, {
    value,
    expires: Date.now() + Math.min(MEMORY_TTL_MS, ttlSec * 1000),
  });
  if (memory.size > MEMORY_MAX_ENTRIES) {
    memory.delete(memory.keys().next().value);
  }
}

function recall(key) {
  const hit = memory.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    memory.delete(key);
    return undefined;
  }
  return hit.value;
}

function cacheKey(liveUrl) {
  return CACHE_PREFIX + createHash("sha1").update(liveUrl).digest("hex");
}

async function readCache(key) {
  const local = recall(key);
  if (local !== undefined) return local;

  const raw = await handleRedisOperation("get", key);
  if (!raw) return undefined;
  try {
    const value = JSON.parse(raw);
    if (value && typeof value === "object") {
      remember(key, value);
      return value;
    }
  } catch {
    // Corrupt entry: treat as a miss and let the lookup overwrite it.
  }
  return undefined;
}

async function writeCache(key, value) {
  const ttlSec = value.url
    ? POSITIVE_TTL_SEC
    : value.transient
      ? TRANSIENT_TTL_SEC
      : NEGATIVE_TTL_SEC;
  const stored = { ...value, ttlSec, at: Date.now() };
  remember(key, stored, ttlSec);
  await handleRedisOperation("set", key, JSON.stringify(stored), ttlSec);
  return stored;
}

async function forget(key) {
  memory.delete(key);
  await handleRedisOperation("del", key);
}

// Remembers the cookies a site sets while we follow its redirects. Plenty of
// sites bounce a first visit through a cookie-setting redirect and loop
// forever for a client that throws the cookie away. Kept per host, so a cookie
// is never sent to a different site than the one that set it.
function storeCookies(jars, host, res) {
  const lines =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];
  if (!lines.length) return;
  const jar = jars.get(host) ?? new Map();
  for (const line of lines) {
    const pair = line.split(";")[0];
    const eq = pair.indexOf("=");
    if (eq > 0 && jar.size < 20)
      jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
  jars.set(host, jar);
}

// GET that follows up to MAX_REDIRECTS redirects, re-checking each hop and
// carrying cookies along. Returns the final response with its body unread.
async function safeFetch(startUrl, { signal, accept }) {
  const jars = new Map(); // hostname -> Map(cookie name -> value)
  const chain = [];
  let current = startUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const url = await assertPublicHttpUrl(current);
    chain.push(url.href);

    const headers = { "user-agent": USER_AGENT, accept };
    const jar = jars.get(url.hostname);
    if (jar?.size) {
      headers.cookie = [...jar]
        .map(([name, value]) => `${name}=${value}`)
        .join("; ");
    }

    const res = await fetch(url, { redirect: "manual", signal, headers });
    storeCookies(jars, url.hostname, res);

    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      await res.body?.cancel().catch(() => {});
      current = new URL(location, url).toString();
      continue;
    }
    return { res, url };
  }
  throw new Error(
    `too many redirects (${chain.map((u) => clip(u, 70)).join(" -> ")})`,
  );
}

// ── The site's own OG image ─────────────────────────────────────────────────
const META_TAG = /<meta\s[^>]*>/gi;
const ATTRIBUTE = /([^\s"'<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;

function decodeEntities(text) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;/gi, "'")
    .replace(/&amp;/g, "&");
}

// Scans every <meta> tag, not only the ones in <head>: Next.js sites can
// stream their metadata into the body.
function findMetaImages(html) {
  const found = {};
  for (const [tag] of html.matchAll(META_TAG)) {
    const attrs = {};
    for (const m of tag.matchAll(ATTRIBUTE)) {
      attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
    }
    const name = (attrs.property || attrs.name || "").toLowerCase();
    const content = attrs.content?.trim();
    if (!content) continue;

    if (
      !found.og &&
      (name === "og:image" ||
        name === "og:image:secure_url" ||
        name === "og:image:url")
    ) {
      found.og = decodeEntities(content);
    } else if (
      !found.twitter &&
      (name === "twitter:image" || name === "twitter:image:src")
    ) {
      found.twitter = decodeEntities(content);
    }
  }
  return found;
}

// Returns an absolute https URL, or null if the value is not a usable image
// address.
function toImageUrl(value, base) {
  if (!value || value.length > 2000) return null;
  try {
    const url = new URL(value, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.protocol === "http:") url.protocol = "https:"; // avoid mixed content
    return url.toString();
  } catch {
    return null;
  }
}

async function scanForImages(res, pageUrl) {
  if (!res.body)
    return { urls: [], og: undefined, twitter: undefined, bytes: 0 };
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let html = "";
  let bytes = 0;
  try {
    while (bytes < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (findMetaImages(html).og) break;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  const { og, twitter } = findMetaImages(html);
  const urls = [
    ...new Set([toImageUrl(og, pageUrl), toImageUrl(twitter, pageUrl)]),
  ].filter(Boolean);
  return { urls, og, twitter, bytes };
}

// Confirms the image really loads: 200, and an image content type. Sent with
// no Referer, the same as the card's <img referrerpolicy="no-referrer">.
// Returns null if fine, or a short description of the problem.
async function checkImage(imageUrl) {
  const signal = AbortSignal.timeout(IMAGE_CHECK_TIMEOUT_MS);
  const { res } = await safeFetch(imageUrl, {
    signal,
    accept: "image/*,*/*;q=0.5",
  });
  const type = res.headers.get("content-type") || "";
  await res.body?.cancel().catch(() => {});
  if (!res.ok) return `HTTP ${res.status}`;
  if (!/^image\//i.test(type))
    return `not an image (${type || "no content-type"})`;
  return null;
}

// Resolves to { url, transient }. url is null when no usable image was found.
// transient is true when that was because an attempt FAILED (timeout, server
// error, image fetch error) rather than because the site has no image, so the
// result should not be remembered for long.
async function findOgImage(liveUrl, trace) {
  const signal = AbortSignal.timeout(PAGE_FETCH_TIMEOUT_MS);
  const { res, url } = await safeFetch(liveUrl, {
    signal,
    accept: "text/html,application/xhtml+xml",
  });

  const type = res.headers.get("content-type") || "";
  if (!res.ok || !/html/i.test(type)) {
    await res.body?.cancel().catch(() => {});
    trace.push(
      `page: HTTP ${res.status}${res.ok ? `, but not HTML (${type || "no content-type"})` : ""}`,
    );
    // A 5xx or 429 usually passes; a 403, a 404 or a non-HTML page does not.
    return { url: null, transient: res.status >= 500 || res.status === 429 };
  }

  const { urls, og, twitter, bytes } = await scanForImages(res, url);
  trace.push(
    `page: HTTP ${res.status}; og:image=${og ? clip(og) : "none"}; twitter:image=${twitter ? clip(twitter) : "none"} (read ${Math.round(bytes / 1024)} KB)`,
  );

  let transient = false;
  for (const candidate of urls) {
    try {
      const problem = await checkImage(candidate);
      if (!problem) {
        trace.push(`image ok: ${clip(candidate)}`);
        return { url: candidate, transient: false };
      }
      trace.push(`image rejected (${problem}): ${clip(candidate)}`);
      if (/^HTTP (5\d\d|429)/.test(problem)) transient = true;
    } catch (error) {
      trace.push(`image check failed (${error.message}): ${clip(candidate)}`);
      transient = true;
    }
  }
  return { url: null, transient };
}

// ── One live URL ────────────────────────────────────────────────────────────
// Always resolves to { url, source } or { url: null, reason, transient }.
async function lookupLivePreview(liveUrl, trace = []) {
  let transient = false;
  try {
    const found = await findOgImage(liveUrl, trace);
    if (found.url) return { url: found.url, source: "og" };
    transient = found.transient;
    if (!transient) {
      trace.push(
        "no usable preview image on this site (add an og:image meta tag to get one)",
      );
    }
  } catch (error) {
    transient = true;
    trace.push(`page lookup failed: ${error.message}`);
  }
  return {
    url: null,
    reason: trace[trace.length - 1] ?? "nothing found",
    transient,
  };
}

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return String(url).slice(0, 60);
  }
}

function resolveLivePreview(liveUrl) {
  const key = cacheKey(liveUrl);
  let work = inflight.get(key);
  if (!work) {
    work = (async () => {
      const cached = await readCache(key);
      if (cached !== undefined) return cached;

      const trace = [];
      const value = await lookupLivePreview(liveUrl, trace);
      const stored = await writeCache(key, value);
      console.info(
        `[projectPreview] ${hostOf(liveUrl)} -> ${value.url ? value.source : "none"}; ${trace.join(" | ")}; cached ${stored.ttlSec}s`,
      );
      return stored;
    })().finally(() => inflight.delete(key));
    inflight.set(key, work);
  }
  return work;
}

// ── Public API ──────────────────────────────────────────────────────────────
// Short fingerprint of a live URL. It is part of the screenshot URL, so when a
// project's live_url changes the URL changes too, which gives a fresh capture
// while the old cached screenshot is simply never asked for again.
//
// SCREENSHOT_URL_SALT changes every fingerprint at once. Bump it if responses
// from /api/project-preview were cached by mistake (for example during a bug),
// so every card asks for a fresh URL instead of the poisoned one.
const SCREENSHOT_URL_SALT = "v2";
export function previewVersion(liveUrl) {
  return createHash("sha1")
    .update(`${SCREENSHOT_URL_SALT}:${liveUrl}`)
    .digest("hex")
    .slice(0, 12);
}

function screenshotUrl(project) {
  if (!project.id) return null;
  return `/api/project-preview?id=${project.id}&v=${previewVersion(project.live_url)}`;
}

function githubCardUrl(codeUrl) {
  const match = codeUrl?.match(/github\.com\/([^/]+)\/([^/?#]+)/i);
  if (!match) return null;
  const [, owner, repo] = match;
  return `https://opengraph.githubassets.com/1/${owner}/${repo.replace(/\.git$/, "")}`;
}

const hasLiveSite = (project) =>
  Boolean(project.live_url && project.live_url !== project.code_url);

/**
 * Adds `preview: { urls, isLive }` to every project.
 *
 * `urls` is the list of images for the card to try in order, so an image that
 * is blocked or has moved falls through to the next one before the card gives
 * up and shows its placeholder. Call this from a Server Component: it uses
 * after() to finish slow lookups once the response has been sent.
 */
export async function attachProjectPreviews(projects) {
  const TIMED_OUT = Symbol("timed out");
  const late = [];
  let timer;
  const budget = new Promise((resolve) => {
    timer = setTimeout(resolve, RENDER_BUDGET_MS);
  });

  try {
    const withPreviews = await Promise.all(
      projects.map(async (project) => {
        const isLive = hasLiveSite(project);
        let primary = null;

        if (isLive) {
          const work = resolveLivePreview(project.live_url).catch(() => null);
          const result = await Promise.race([
            work,
            budget.then(() => TIMED_OUT),
          ]);
          if (result === TIMED_OUT) late.push(work);
          else primary = result?.url ?? null;
        }

        const urls = [
          ...new Set([
            project.image,
            primary,
            isLive ? screenshotUrl(project) : null,
            githubCardUrl(project.code_url),
          ]),
        ].filter(Boolean);
        return { ...project, preview: { urls, isLive } };
      }),
    );

    if (late.length) after(() => Promise.allSettled(late));
    return withPreviews;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Debug report for GET /api/user/previews. Without `refresh` it only reads the
 * cache. With `refresh` it clears each live project's cached entry, looks it
 * up again step by step, and returns what happened at every step.
 */
export async function inspectProjectPreviews(
  projects,
  { refresh = false } = {},
) {
  // Does Redis actually answer? (A miss and an outage both read back as null.)
  await handleRedisOperation("set", "preview:probe", "1", 30);
  const redisWorks =
    (await handleRedisOperation("get", "preview:probe")) === "1";

  const report = [];
  for (const project of projects) {
    if (!hasLiveSite(project)) {
      report.push({
        name: project.name,
        note: "no separate live URL, so the card uses the GitHub repo image",
        githubCard: githubCardUrl(project.code_url),
      });
      continue;
    }

    const key = cacheKey(project.live_url);
    const entry = {
      name: project.name,
      live_url: project.live_url,
      screenshot: `${screenshotUrl(project)} (open this to test the screenshot step on its own)`,
    };
    const summarize = (v) => ({
      url: v.url,
      source: v.source ?? null,
      reason: v.reason ?? null,
      cachedForSec: v.ttlSec,
      ageSec: v.at ? Math.round((Date.now() - v.at) / 1000) : null,
    });

    if (refresh) {
      await forget(key);
      const steps = [];
      const value = await lookupLivePreview(project.live_url, steps);
      entry.action = "looked up fresh and cached";
      entry.result = summarize(await writeCache(key, value));
      entry.steps = steps;
    } else {
      const cached = await readCache(key);
      entry.action = "read from cache";
      entry.result = cached
        ? summarize(cached)
        : "not cached yet: open the profile once, or add ?refresh=1 to run a lookup now";
    }
    report.push(entry);
  }

  return {
    config: {
      redisWorks,
      vercelEnv: process.env.VERCEL_ENV || "development",
    },
    projects: report,
  };
}

// Images for links that are not saved yet (used by the edit page).
export async function draftPreview(liveUrl, codeUrl) {
  const isLive = hasLiveSite({ live_url: liveUrl, code_url: codeUrl });
  const found = isLive ? await resolveLivePreview(liveUrl) : null;
  return { isLive, og: found?.url ?? null, github: githubCardUrl(codeUrl) };
}
