// app/sitemap.js
//
// Served at /sitemap.xml. Lists the home page, the four tools and every
// public profile. Only usernames are selected from the database, so no
// emails or other profile data are loaded here.
//
// Regenerated at most once an hour, so a new profile shows up in the sitemap
// within the hour without a redeploy. If the database is unreachable the
// static pages are still returned.
import prisma from "@/lib/db";
import { menuItems } from "@/constants";

export const revalidate = 3600;

export default async function sitemap() {
  const base = (
    process.env.NEXT_PUBLIC_BASE_URL || "https://angstrom.vercel.app"
  ).replace(/\/$/, "");

  const staticRoutes = [
    { url: base, changeFrequency: "monthly", priority: 1 },
    ...menuItems.top.filter((item) => item.path !== "/resume").map((item) => ({
      url: `${base}${item.path}`,
      changeFrequency: "monthly",
      priority: 0.7,
    })),
  ];

  let profileRoutes = [];
  try {
    const users = await prisma.user.findMany({
      select: { username: true },
      orderBy: { id: "asc" },
    });
    profileRoutes = users.map(({ username }) => ({
      url: `${base}/users/${encodeURIComponent(username)}`,
      changeFrequency: "weekly",
      priority: 0.6,
    }));
  } catch (error) {
    console.error("[sitemap] could not load profiles:", error.message);
  }

  return [...staticRoutes, ...profileRoutes];
}
