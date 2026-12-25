// app/api/project-preview/route.js
//
// GET /api/project-preview?id=<project id>&v=<fingerprint of its live URL>
//
// Returns a WebP screenshot of that project's live site. It is what the
// project card falls back to when a site has no og:image, so every project
// gets a real preview whoever added it.
//
// Where the image comes from:
//   1. The stored screenshot (ProjectScreenshot table), normally taken when the
//      owner saved the profile (see lib/projectScreenshots.js). This is a plain
//      database read: no browser runs, and it is the same image in every region.
//   2. Only if there is none yet (a profile saved before this existed, or a
//      project the save had no time for): the first visitor's request takes the
//      screenshot, stores it, and everyone after that gets path 1.
//
// The response is also cached by Vercel's CDN for a day, so even the database
// read happens rarely. Failures are NOT cached by the CDN: they are remembered
// on the server instead (see lib/projectScreenshots.js), where the owner can read
// the reason and saving the profile can clear them.
//
// Safe to leave public because:
//   - It never takes a URL from the request. It looks up the project's own
//     live_url in the database, and `v` must match that URL's fingerprint.
//   - Any other query parameter is refused, so nobody can add junk parameters
//     to dodge the CDN cache and force new captures.
//   - Capturing is rate limited per visitor, and only ever opens public http(s)
//     addresses (see lib/safeUrl.js).
import prisma from "@/lib/db";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/rateLimit";
import {
  captureAndStore,
  getRecentFailure,
  getStoredScreenshot,
} from "@/lib/projectScreenshots";
import { draftPreview, previewVersion } from "@/lib/projectPreview";

// Only the fallback path opens a site, which can take a while on a cold start.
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
      const stored = await getStoredScreenshot(id, liveUrl);
      if (stored) {
        image = stored.image;
      } else {
        // Nothing stored yet, so this request has to open the site. That is the
        // expensive path. A project that failed within the last hour is not
        // tried again (and costs no browser run): the card shows GitHub's image.
        if (await getRecentFailure({ id, live_url: liveUrl })) {
          return fail(
            502,
            "Could not capture a screenshot.",
            "private, max-age=300",
          );
        }
        // Keep each visitor's rate of real attempts low.
        const ip =
          request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
          "unknown";
        const { ok } = await rateLimit(`project-preview:${ip}`, 30, 60);
        if (!ok) return fail(429, "Too many requests.", "no-store");

        image = await captureAndStore({ id, live_url: liveUrl });
      }
    } catch (error) {
      console.warn(`[project-preview] ${id} (${liveUrl}): ${error.message}`);
      // Nothing here is cached by the CDN: a busy server is temporary, and the
      // real failures are already remembered for an hour by captureAndStore().
      // The browser may keep a failure for 5 minutes so one visitor's page does
      // not ask again on every reload. The card shows GitHub's image meanwhile.
      return error.code === "BUSY"
        ? fail(503, "Busy, try again shortly.", "no-store")
        : fail(502, "Could not capture a screenshot.", "private, max-age=300");
    }

    return send(
      200,
      {
        "Content-Type": "image/webp",
        "Content-Length": String(image.byteLength),
        // Browser: 1 day. CDN: 1 day, and it may serve a stale copy for a
        // further week while it fetches a fresh one. Short on purpose now that
        // the image is cheap to read: a re-taken screenshot shows up within a day.
        "Cache-Control":
          "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      },
      image,
    );
  } catch (error) {
    console.error("[project-preview] unexpected error:", error);
    return fail(500, "Something went wrong.", "no-store");
  }
}

// POST { live_url, code_url }: what the card would show for links that are not
// saved yet. Unlike GET it takes a URL, so it is for signed-in people only and
// rate limited. Nothing is stored. It lives here because only this route ships
// the browser.
export async function POST(request) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return fail(401, "Sign in first.", "no-store");
  const { ok } = await rateLimit(`preview-draft:${email}`, 10, 60);
  if (!ok) return fail(429, "Too many requests.", "no-store");

  try {
    const { live_url, code_url } = await request.json();
    const { isLive, og, github } = await draftPreview(live_url, code_url);
    let shot = null;
    if (isLive && !og) {
      try {
        const { captureScreenshot } = await import("@/lib/captureScreenshot");
        const image = await captureScreenshot(live_url);
        shot = `data:image/webp;base64,${Buffer.from(image).toString("base64")}`;
      } catch (error) {
        console.warn(`[project-preview] draft ${live_url}: ${error.message}`);
      }
    }
    return Response.json(
      { urls: [og, shot, github].filter(Boolean) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.warn(`[project-preview] draft: ${error.message}`);
    return fail(400, "Could not build a preview.", "no-store");
  }
}
