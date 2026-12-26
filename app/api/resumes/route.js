import { z } from "zod";
import prisma from "@/lib/db";
import { MAX_RESUMES, resumeDataSchema, resumeName } from "@/lib/resume/schema";
import { resumeFromPortfolio } from "@/lib/resume/fromPortfolio";
import { listResumes, reply, withUser } from "@/lib/resume/server";

// Without `data`, the new resume is built from the portfolio.
const createSchema = z.object({
  name: resumeName,
  data: resumeDataSchema.optional(),
  jobDescription: z.string().max(20000).optional(),
});

export const POST = withUser(async (request, user) => {
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply({ error: parsed.error.issues[0].message }, 400);

  const existing = await listResumes(user);
  if (existing.length >= MAX_RESUMES) {
    return reply({ error: `You can keep up to ${MAX_RESUMES} resumes. Delete one first.` }, 400);
  }

  const { name, jobDescription } = parsed.data;
  const data = parsed.data.data || resumeFromPortfolio(user, existing[0]?.data);
  const resume = await prisma.resume.create({ data: { userId: user.id, name, data, jobDescription } });
  return reply({ resume }, 201);
});
