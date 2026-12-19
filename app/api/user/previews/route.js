// app/api/user/previews/route.js
//
// Debug view for the signed-in person's own project previews.
//
//   GET /api/user/previews            what is cached for each live project
//   GET /api/user/previews?refresh=1  clear the cache, look each one up again
//                                     now, and show every step and its result
//   GET /api/user/previews?capture=1  take a screenshot right now of every live
//                                     project that has none for its current URL
//                                     (one at a time, stops after ~35 s; run it
//                                     again for the rest)
//   GET /api/user/previews?capture=all  the same for every live project, even
//                                     those that already have one. An existing
//                                     screenshot is only replaced by a new one
//                                     that succeeds.
//
// Every live project also shows what screenshot is stored for it and, if the
// last capture failed, why.
//
// Needs a signed-in session and only ever shows that person's own projects.
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserByEmail } from "@/action/user";
import { rateLimit } from "@/lib/rateLimit";
import { inspectProjectPreviews } from "@/lib/projectPreview";
import {
  captureAndStore,
  describeStoredScreenshot,
  hasLiveSite,
} from "@/lib/projectScreenshots";

// A refresh or a capture works through the projects one after another.
export const maxDuration = 60;

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "CDN-Cache-Control": "no-store",
};

const reply = (body, status = 200, headers = {}) =>
  NextResponse.json(body, {
    status,
    headers: { ...NO_CACHE, ...headers },
  });

export async function GET(request) {
  try {
    const session = await auth();
    const email = session?.user?.email;
    if (!email)
      return reply({ error: "You must be signed in to do this." }, 401);

    // A refresh makes outgoing requests to every project site, so keep it tight.
    const { ok, retryAfter } = await rateLimit(`preview-debug:${email}`, 6, 60);
    if (!ok) {
      return reply(
        { error: "Too many requests. Please wait a moment and try again." },
        429,
        { "Retry-After": String(retryAfter) },
      );
    }

    const user = await getUserByEmail(email, true);
    if (!user) return reply({ error: "User not found." }, 404);

    const params = new URL(request.url).searchParams;
    const refresh = params.get("refresh") === "1";
    // "1" = only what is missing, "all" = every live project, otherwise off.
    const capture = ["1", "all"].includes(params.get("capture"))
      ? params.get("capture")
      : null;
    const projects = user.projects ?? [];
    const report = await inspectProjectPreviews(projects, { refresh });

    // Add what is stored for each live project, and capture now if asked to.
    const started = Date.now();
    for (const entry of report.projects) {
      const project = projects.find((p) => p.name === entry.name);
      if (!project || !hasLiveSite(project)) continue;

      if (capture) {
        const before = await describeStoredScreenshot(project);
        const alreadyHave = before.stored && before.forCurrentUrl;
        if (alreadyHave && capture !== "all") {
          entry.capturedNow =
            "skipped: already stored (use ?capture=all to retake it)";
        } else if (Date.now() - started > 35000) {
          entry.capturedNow = "skipped: out of time, run it again for the rest";
        } else {
          try {
            // ignoreFailure: the whole point here is to try again right now.
            const image = await captureAndStore(project, {
              ignoreFailure: true,
            });
            entry.capturedNow = `stored, ${Math.round(image.length / 1024)} KB`;
          } catch (error) {
            entry.capturedNow = `failed: ${error.message}`;
          }
        }
      }
      entry.storedScreenshot = await describeStoredScreenshot(project);
    }
    return reply(report);
  } catch (error) {
    console.error("[api/user/previews] unexpected error:", error);
    return reply({ error: "Something went wrong on our side." }, 500);
  }
}
