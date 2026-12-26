import { randomUUID } from "node:crypto";
import { z } from "zod";
import prisma from "@/lib/db";
import { resumeDataSchema, resumeName } from "@/lib/resume/schema";
import { resumeFromPortfolio } from "@/lib/resume/fromPortfolio";
import { reply, withUser } from "@/lib/resume/server";
import { forgetSharedResume } from "@/lib/resume/shared";

const updateSchema = z.object({
  name: resumeName,
  data: resumeDataSchema,
  jobDescription: z.string().max(20000).optional(),
});
const notFound = () => reply({ error: "Resume not found." }, 404);

// Every query filters on userId, so one person can never touch another's resume.

// A fresh copy from the portfolio, for "Reset from portfolio". Saves nothing.
export const GET = withUser(async (request, user, { id }) => {
  const resume = await prisma.resume.findFirst({ where: { id, userId: user.id } });
  return resume ? reply({ data: resumeFromPortfolio(user, resume.data) }) : notFound();
});

export const PUT = withUser(async (request, user, { id }) => {
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return reply({ error: `${issue.path.join(".")}: ${issue.message}` }, 400);
  }
  const { count } = await prisma.resume.updateMany({ where: { id, userId: user.id }, data: parsed.data });
  return count ? reply({ ok: true }) : notFound();
});

const shareSchema = z.object({ isPublic: z.boolean(), onPortfolio: z.boolean() });

// Who can see it. Kept apart from PUT, so saving a resume never changes this.
export const PATCH = withUser(async (request, user, { id }) => {
  const parsed = shareSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply({ error: "Invalid request." }, 400);
  const resume = await prisma.resume.findFirst({ where: { id, userId: user.id }, select: { shareId: true, updatedAt: true } });
  if (!resume) return notFound();

  const { isPublic } = parsed.data;
  const onPortfolio = isPublic && parsed.data.onPortfolio;
  // A new id each time it is made public, so an old link stays dead.
  const shareId = isPublic ? resume.shareId || randomUUID() : null;
  const others = onPortfolio
    ? await prisma.resume.findMany({ where: { userId: user.id, onPortfolio: true, id: { not: id } }, select: { id: true, updatedAt: true } })
    : [];
  // `updatedAt` is passed back so that sharing doesn't count as an edit.
  await prisma.$transaction([
    ...others.map((o) => prisma.resume.update({ where: { id: o.id }, data: { onPortfolio: false, updatedAt: o.updatedAt } })),
    prisma.resume.update({ where: { id }, data: { shareId, onPortfolio, updatedAt: resume.updatedAt } }),
  ]);
  await forgetSharedResume(user.id);
  return reply({ shareId, onPortfolio });
});

export const DELETE = withUser(async (request, user, { id }) => {
  const { count } = await prisma.resume.deleteMany({ where: { id, userId: user.id } });
  if (count) await forgetSharedResume(user.id);
  return count ? reply({ ok: true }) : notFound();
});
