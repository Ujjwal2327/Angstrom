// app/api/user/route.js
import { z } from "zod";
import { createUser, getUserByEmail, updateUser } from "@/action/user";
import { auth } from "@/auth";
import { formSchema } from "@/components/forms/ProfileForm/schemas/formSchema";
import { rateLimit } from "@/lib/rateLimit";
import { ActionError } from "@/utils";
import { warmProjectScreenshots } from "@/lib/projectScreenshots";
import { NextResponse, after } from "next/server";

// Saving can need more than 10s on a cold start.
export const maxDuration = 60;

// Shared no-cache headers — user data must never be served stale.
const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "CDN-Cache-Control": "no-store",
};

// Per signed-in person, per minute. Reads are generous because the menu and
// the command palette each fetch the profile once per page load; writes are
// tight because a person only saves by hand.
const LIMITS = {
  read: { limit: 60, windowSec: 60 },
  write: { limit: 10, windowSec: 60 },
};

// Only these fields may be set at sign-up. Zod drops every other key.
const registerSchema = z.object({
  username: formSchema.shape.username,
  firstname: z.string().trim().max(100).nullish(),
  lastname: z.string().trim().max(100).nullish(),
  pic: z.string().trim().url().startsWith("https://").max(500).nullish(),
});

const reply = (body, status = 200, headers = {}) =>
  NextResponse.json(body, {
    status,
    headers: { ...NO_CACHE, ...headers },
  });

const unauthorized = () =>
  reply({ error: "You must be signed in to do this." }, 401);

const invalid = (error) => {
  const issue = error.issues[0];
  return reply({ error: `${issue.path.join(".")}: ${issue.message}` }, 400);
};

// ActionError messages are written for people ("Username already taken.")
// and are passed through. Anything else (a Prisma or network error) is logged
// here and replaced with a generic message, so internals never reach the
// browser.
const failed = (error) => {
  if (error instanceof ActionError) return reply({ error: error.message }, 400);
  console.error("[api/user] unexpected error:", error);
  return reply(
    { error: "Something went wrong on our side. Please try again." },
    500,
  );
};

// Signed-in check plus rate limit, in that order, so signed-out requests
// never touch Redis. Returns { email } to continue or { response } to stop.
async function guard(kind) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return { response: unauthorized() };

  const { limit, windowSec } = LIMITS[kind];
  const { ok, retryAfter } = await rateLimit(
    `user-api:${kind}:${email}`,
    limit,
    windowSec,
  );
  if (!ok) {
    return {
      response: reply(
        { error: "Too many requests. Please wait a moment and try again." },
        429,
        { "Retry-After": String(retryAfter) },
      ),
    };
  }
  return { email };
}

// A malformed or non-object body is the caller's mistake (400), not a
// server error.
async function readBody(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body)
      ? body
      : null;
  } catch {
    return null;
  }
}

const badBody = () =>
  reply({ error: "Request body must be a JSON object." }, 400);

export async function POST(request) {
  try {
    const { email, response } = await guard("write");
    if (response) return response;

    const body = await readBody(request);
    if (!body) return badBody();

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return invalid(parsed.error);

    const user = await createUser({ ...parsed.data, email }, true);
    return reply({ user }, 201);
  } catch (error) {
    return failed(error);
  }
}

// Returns only the signed-in person's own record. Any ?email= is ignored.
export async function GET() {
  try {
    const { email, response } = await guard("read");
    if (response) return response;

    const user = await getUserByEmail(email, true);
    return reply({ user });
  } catch (error) {
    return failed(error);
  }
}

export async function PUT(request) {
  try {
    const { email, response } = await guard("write");
    if (response) return response;

    const body = await readBody(request);
    if (!body) return badBody();

    // Validate on the server. Unknown keys (id, userId, nested relation
    // writes) are removed here, at every level.
    const parsed = formSchema.safeParse({ ...body, email });
    if (!parsed.success) return invalid(parsed.error);

    const user = await updateUser(parsed.data, true);

    // Ask for screenshots of any new or changed live sites now, after the
    // response has gone out, so no visitor ever waits for one. Each one is taken
    // by /api/project-preview in its own function run, in parallel; this route
    // itself never opens a browser (see lib/projectScreenshots.js).
    const origin = new URL(request.url).origin;
    after(() => warmProjectScreenshots(user.projects, { origin }));

    return reply({ user });
  } catch (error) {
    return failed(error);
  }
}
