// app/api/user/route.js
import { z } from "zod";
import { createUser, getUserByEmail, updateUser } from "@/action/user";
import { auth } from "@/auth";
import { formSchema } from "@/components/forms/ProfileForm/schemas/formSchema";
import { NextResponse } from "next/server";

// Saving can need more than 10s on a cold start.
export const maxDuration = 60;

// Shared no-cache headers — user data must never be served stale.
const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "CDN-Cache-Control": "no-store",
};

// Only these fields may be set at sign-up. Zod drops every other key.
const registerSchema = z.object({
  username: formSchema.shape.username,
  firstname: z.string().trim().max(100).nullish(),
  lastname: z.string().trim().max(100).nullish(),
  pic: z.string().trim().url().nullish(),
});

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: NO_CACHE });

const unauthorized = () => reply({ error: "You must be signed in to do this." }, 401);

const invalid = (error) => {
  const issue = error.issues[0];
  return reply({ error: `${issue.path.join(".")}: ${issue.message}` }, 400);
};

const failed = (error) =>
  reply({ error: error.message || "An unexpected error occurred." }, 400);

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) return unauthorized();

    const parsed = registerSchema.safeParse(await request.json());
    if (!parsed.success) return invalid(parsed.error);

    const user = await createUser(
      { ...parsed.data, email: session.user.email },
      true,
    );
    return reply({ user }, 201);
  } catch (error) {
    return failed(error);
  }
}

// Returns only the signed-in person's own record. Any ?email= is ignored.
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) return unauthorized();

    const user = await getUserByEmail(session.user.email, true);
    return reply({ user });
  } catch (error) {
    return failed(error);
  }
}

export async function PUT(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) return unauthorized();

    // Validate on the server. Unknown keys (id, userId, nested relation
    // writes) are removed here, at every level.
    const parsed = formSchema.safeParse({
      ...(await request.json()),
      email: session.user.email,
    });
    if (!parsed.success) return invalid(parsed.error);

    const user = await updateUser(parsed.data, true);
    return reply({ user });
  } catch (error) {
    return failed(error);
  }
}
