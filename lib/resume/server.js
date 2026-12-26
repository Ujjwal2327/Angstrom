// Server-only helpers for the resume pages and API.
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserByEmail } from "@/action/user";
import prisma from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";
import { resumeFromPortfolio, upgradeSaved } from "./fromPortfolio";

export const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function currentUser() {
  const session = await auth();
  return session?.user?.email ? getUserByEmail(session.user.email) : null;
}

export async function listResumes(user) {
  const resumes = await prisma.resume.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } });
  return resumes.map((r) => ({ ...r, data: upgradeSaved(r.data, user) }));
}

// The first visit creates a resume from the portfolio. The id is fixed per user,
// so two tabs opening at once cannot create two.
export async function listOrCreateResumes(user) {
  const resumes = await listResumes(user);
  if (resumes.length) return resumes;
  await prisma.resume.createMany({
    data: [{ id: `default-${user.id}`, userId: user.id, name: "Default", data: resumeFromPortfolio(user) }],
    skipDuplicates: true,
  });
  return listResumes(user);
}

// Signed-in check, rate limit and error handling for every resume API route.
export function withUser(handler) {
  return async (request, context) => {
    try {
      const user = await currentUser();
      if (!user) return reply({ error: "You must be signed in to do this." }, 401);
      const { ok } = await rateLimit(`resume-api:${user.id}`, 30, 60);
      if (!ok) return reply({ error: "Too many requests. Please wait a moment and try again." }, 429);
      return await handler(request, user, await context?.params);
    } catch (error) {
      console.error("[api/resumes]", error);
      return reply({ error: "Something went wrong on our side. Please try again." }, 500);
    }
  };
}
