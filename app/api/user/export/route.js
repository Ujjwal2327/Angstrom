// GET /api/user/export: the signed-in person's own content, as one JSON file.
// scripts/restore-export.mjs loads it into an empty database. There is no way to
// upload it through the site.
//
// Every field is listed by name, so database ids and any column added later stay
// out unless someone adds them here. Read from Postgres, never from the Redis
// cache, so a backup cannot be stale. Screenshots are taken again automatically.
import prisma from "@/lib/db";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/rateLimit";

const fail = (error, status) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

const pick = (...keys) => Object.fromEntries(keys.map((k) => [k, true]));
const ordered = (...keys) => ({ orderBy: { order: "asc" }, select: pick(...keys) });

export async function GET() {
  try {
    const email = (await auth())?.user?.email;
    if (!email) return fail("Sign in first.", 401);
    if (!(await rateLimit(`export:${email}`, 5, 60)).ok) {
      return fail("Too many exports. Please wait a minute.", 429);
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        ...pick("username", "email", "firstname", "lastname", "pic", "showEmail", "about", "achievements", "profiles", "skills", "sectionOrder"),
        projects: ordered("name", "code_url", "live_url", "category", "skills", "about", "image"),
        education: ordered("institution", "degree", "specialization", "score", "start", "end"),
        experience: ordered("company", "company_url", "position", "start", "end", "about"),
        highlights: ordered("label", "figure", "title", "description"),
        resumes: {
          orderBy: { createdAt: "asc" },
          select: pick("name", "data", "jobDescription", "shareId", "onPortfolio", "createdAt", "updatedAt"),
        },
      },
    });
    if (!user) return fail("User not found.", 404);
    // Images are not exported, and links to uploaded ones are blanked.
    const body = JSON.stringify(
      {
        format: "angstrom-export",
        version: 2,
        exportedAt: new Date().toISOString(),
        user: JSON.parse(JSON.stringify(user).replace(/\/api\/image\/[a-z0-9]+/gi, "")),
      },
      null,
      2,
    );

    const date = new Date().toISOString().slice(0, 10);
    return new Response(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="angstrom-export-${date}.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[api/user/export]", error);
    return fail("Export failed. Please try again.", 500);
  }
}
