// app/api/user/previews/route.js
//
// Debug view for the signed-in person's own project previews.
//
//   GET /api/user/previews            what is cached for each live project
//   GET /api/user/previews?refresh=1  clear the cache, look each one up again
//                                     now, and show every step and its result
//
// Needs a signed-in session and only ever shows that person's own projects.
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserByEmail } from "@/action/user";
import { rateLimit } from "@/lib/rateLimit";
import { inspectProjectPreviews } from "@/lib/projectPreview";

// A refresh looks up each project's site one after another.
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

    const refresh = new URL(request.url).searchParams.get("refresh") === "1";
    const report = await inspectProjectPreviews(user.projects ?? [], {
      refresh,
    });
    return reply(report);
  } catch (error) {
    console.error("[api/user/previews] unexpected error:", error);
    return reply({ error: "Something went wrong on our side." }, 500);
  }
}
