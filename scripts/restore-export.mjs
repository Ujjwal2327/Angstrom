// Loads a file made by "Export my data" into the database in DATABASE_URL.
// Create the tables first (npx prisma migrate deploy). It stops without writing
// anything if that email or username is already there.
//
//   npm run db:restore -- path/to/angstrom-<username>-<date>.json
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run db:restore -- <export.json>");
  process.exit(1);
}

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL });

// Only these are read from the file, so it cannot set anything else.
const pick = (row, keys) =>
  Object.fromEntries(keys.split(" ").filter((k) => row[k] !== undefined && row[k] !== null).map((k) => [k, row[k]]));
const FIELDS = {
  user: "username email firstname lastname pic showEmail about achievements profiles skills sectionOrder",
  project: "name code_url live_url category skills about image",
  education: "institution degree specialization score start end",
  experience: "company company_url position start end about",
  highlight: "label figure title description",
  resume: "name data jobDescription shareId onPortfolio createdAt updatedAt",
};

async function main() {
  const backup = JSON.parse(await readFile(file, "utf8"));
  // Version 1 files (with database ids) still load.
  if (backup.format !== "angstrom-export" || ![1, 2].includes(backup.version)) {
    throw new Error("This is not an Angstrom export file.");
  }

  // Only older export files carry images.
  const images = backup.images ?? [];
  // Uploads get new ids, and every link to them is rewritten to match.
  const ids = new Map(images.map((i) => [i.ref ?? i.id, randomUUID().replaceAll("-", "")]));
  const source = JSON.parse(
    JSON.stringify(backup.user).replace(/\/api\/image\/([a-z0-9]+)/gi, (url, ref) =>
      ids.has(ref) ? `/api/image/${ids.get(ref)}` : url,
    ),
  );
  const user = pick(source, FIELDS.user);

  if (await prisma.user.findFirst({ where: { OR: [{ email: user.email }, { username: user.username }] } })) {
    throw new Error(`${user.email} or @${user.username} already exists. Nothing was restored.`);
  }

  // One transaction: either everything is restored or nothing is.
  await prisma.$transaction(
    async (tx) => {
      const { id: userId } = await tx.user.create({ data: user });
      const ordered = (rows, fields) => rows.map((row, order) => ({ ...pick(row, fields), order, userId }));

      await tx.project.createMany({ data: ordered(source.projects, FIELDS.project) });
      await tx.education.createMany({ data: ordered(source.education, FIELDS.education) });
      await tx.experience.createMany({ data: ordered(source.experience, FIELDS.experience) });
      await tx.highlight.createMany({ data: ordered(source.highlights, FIELDS.highlight) });
      await tx.image.createMany({
        data: images.map((i) => ({ id: ids.get(i.ref ?? i.id), data: Buffer.from(i.data, "base64"), userId })),
      });
      // The share id is kept, so public /r/... links still work.
      await tx.resume.createMany({ data: source.resumes.map((r) => ({ ...pick(r, FIELDS.resume), userId })) });
    },
    { maxWait: 10000, timeout: 120000 },
  );

  console.log(
    `Restored @${user.username}: ${source.projects.length} projects, ${source.education.length} education, ` +
      `${source.experience.length} experience, ${source.highlights.length} highlights, ` +
      `${source.resumes.length} resumes, ${images.length} images.`,
  );
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
