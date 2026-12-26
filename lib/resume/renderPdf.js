// Server only. Prints the HTML the editor sends with headless Chromium. The HTML
// is untrusted, so scripts are off and nothing outside it can be loaded.
import { enqueue, launchBrowser } from "@/lib/captureScreenshot";

const TIMEOUT_MS = 40000;

export function renderPdf(html) {
  return enqueue(async () => {
    const browser = await launchBrowser();
    const killer = setTimeout(() => browser.process()?.kill("SIGKILL"), TIMEOUT_MS);
    try {
      const page = await browser.newPage();
      await page.setJavaScriptEnabled(false);
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        const inline = /^(data|about):/.test(request.url());
        (inline ? request.continue() : request.abort("blockedbyclient")).catch(() => {});
      });
      await page.setContent(html, { waitUntil: "load", timeout: 15000 });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      return await page.pdf({ preferCSSPageSize: true, printBackground: true });
    } finally {
      clearTimeout(killer);
      await browser.close().catch(() => {});
    }
  });
}
