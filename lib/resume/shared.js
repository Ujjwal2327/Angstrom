// Server-only. The resume a user shows on their portfolio, cached so that a
// profile view does not need Postgres for it.
import prisma from "@/lib/db";
import { handleRedisOperation } from "@/lib/redis";

const key = (userId) => `shared-resume:${userId}`;
const TTL_SEC = 60 * 60;

export async function getSharedResume(userId) {
  const cached = await handleRedisOperation("get", key(userId));
  // "null" is cached too: most profiles have no shared resume.
  if (cached) return JSON.parse(cached);

  const resume = await prisma.resume.findFirst({
    where: { userId, onPortfolio: true, shareId: { not: null } },
    select: { id: true, shareId: true },
  });
  await handleRedisOperation("set", key(userId), JSON.stringify(resume), TTL_SEC);
  return resume;
}

// Call after anything that changes which resume is shared.
export const forgetSharedResume = (userId) =>
  handleRedisOperation("del", key(userId));
