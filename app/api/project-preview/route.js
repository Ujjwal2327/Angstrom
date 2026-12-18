// app/api/project-preview/route.js
//
// GET /api/project-preview?id=<project id>&v=<fingerprint of its live URL>
//
// Returns a WebP screenshot of that project's live site. It is what the
// project card falls back to when a site has no og:image, so every project
// gets a real preview whoever added it.
//
// The first request for a project takes a few seconds while Chromium opens the
// site. The response is then cached by Vercel's CDN for 30 days (and by the
// visitor's browser for a day), so everyone after that gets the image
// instantly and no browser has to run again.
//
// Safe to leave public because:
//   - It never takes a URL from the request. It looks up the project's own
//     live_url in the database, and `v` must match that URL's fingerprint.
//   - Any other query parameter is refused, so nobody can add junk parameters
//     to dodge the CDN cache and force new captures.
//   - Failed captures per visitor are rate limited, and the capture itself
//     only ever opens public http(s) addresses (see lib/safeUrl.js).
import prisma from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";
import { captureScreenshot } from "@/lib/captureScreenshot";
import { previewVersion } from "@/lib/projectPreview";

// Opening a site can take a while, especially on a cold start.
export const maxDuration = 60;

const ALLOWED_PARAMS = new Set(["id", "v"]);

const send = (status, headers = {}, body = null) =>
  new Response(body, {
    status,
    headers: { "X-Robots-Tag": "noindex", ...headers },
  });

const fail = (status, message, cache) =>
  send(
    status,
    { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": cache },
    message,
  );

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // Only ?id=..&v=.. is accepted (see the note above about the CDN cache).
    for (const key of searchParams.keys()) {
      if (!ALLOWED_PARAMS.has(key))
        return fail(400, "Unexpected parameter.", "no-store");
    }
    const id = Number(searchParams.get("id"));
    const version = searchParams.get("v") ?? "";
    if (!Number.isInteger(id) || id <= 0 || !/^[0-9a-f]{12}$/.test(version)) {
      return fail(400, "Bad request.", "no-store");
    }

    // Reaching this code means the CDN did not have the image, so this is the
    // expensive path: keep each visitor's rate of attempts low.
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    const { ok } = await rateLimit(`project-preview:${ip}`, 30, 60);
    if (!ok) {
      return fail(429, "Too many requests.", "no-store");
    }

    const project = await prisma.project.findUnique({
      where: { id },
      select: { live_url: true, code_url: true },
    });
    const liveUrl = project?.live_url;
    const hasLiveSite = Boolean(liveUrl && liveUrl !== project.code_url);
    // Missing, deleted, or the live URL changed since the page was rendered.
    if (!hasLiveSite || previewVersion(liveUrl) !== version) {
      return fail(
        404,
        "No preview for this project.",
        "public, max-age=60, s-maxage=300",
      );
    }

    let image;
    try {
      image = await captureScreenshot(liveUrl);
    } catch (error) {
      console.warn(`[project-preview] ${id} (${liveUrl}): ${error.message}`);
      // Busy is temporary. Anything else (site down, blocks bots, renders blank)
      // is remembered for 6 hours, because every attempt runs a whole browser
      // and a site that always fails should not be retried all day. The card
      // shows the GitHub image meanwhile.
      return error.code === "BUSY"
        ? fail(
            503,
            "Busy, try again shortly.",
            "public, max-age=10, s-maxage=30",
          )
        : fail(
            502,
            "Could not capture a screenshot.",
            "public, max-age=300, s-maxage=21600",
          );
    }

    return send(
      200,
      {
        "Content-Type": "image/webp",
        "Content-Length": String(image.length),
        // Browser: 1 day. CDN: 30 days, and it may serve a stale copy for a
        // further week while it fetches a fresh one.
        "Cache-Control":
          "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800",
      },
      image,
    );
  } catch (error) {
    console.error("[project-preview] unexpected error:", error);
    return fail(500, "Something went wrong.", "no-store");
  }
}
