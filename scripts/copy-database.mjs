// scripts/copy-database.mjs
// Copies every profile from the old database (Neon) into the new one (Supabase).
// It only reads the old database, and it stops if the new one already has users.
// Create the tables first: npx prisma migrate deploy
//
//   node --env-file=.env.migrate scripts/copy-database.mjs
import { PrismaClient } from "@prisma/client";

const { SOURCE_DATABASE_URL, TARGET_DATABASE_URL } = process.env;

if (!SOURCE_DATABASE_URL || !TARGET_DATABASE_URL) {
  console.error("Set SOURCE_DATABASE_URL and TARGET_DATABASE_URL.");
  process.exit(1);
}

const source = new PrismaClient({ datasourceUrl: SOURCE_DATABASE_URL });
const target = new PrismaClient({ datasourceUrl: TARGET_DATABASE_URL });

// Users first: the other tables point at them.
const TABLES = [
  ["user", "User"],
  ["project", "Project"],
  ["education", "Education"],
  ["experience", "Experience"],
];

async function main() {
  if (await target.user.count()) {
    throw new Error("The new database already has users. Nothing was copied.");
  }

  const rows = {};
  for (const [model] of TABLES) {
    rows[model] = await source[model].findMany({ orderBy: { id: "asc" } });
  }
  // Prisma rejects a literal null for a Json column. Leaving it out stores NULL.
  for (const user of rows.user) {
    if (user.profiles === null) delete user.profiles;
  }

  // One transaction: either everything is copied or nothing is.
  await target.$transaction(
    async (tx) => {
      for (const [model, table] of TABLES) {
        if (rows[model].length) {
          await tx[model].createMany({ data: rows[model] });
        }
        // Ids were copied as they are, so move the id counter past them.
        await tx.$queryRawUnsafe(
          `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 0) + 1, false)`,
        );
      }
    },
    { maxWait: 10000, timeout: 120000 },
  );

  for (const [model, table] of TABLES) {
    console.log(
      `${table}: ${rows[model].length} read, ${await target[model].count()} now in the new database`,
    );
  }
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([source.$disconnect(), target.$disconnect()]));
