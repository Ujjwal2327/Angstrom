// app/robots.js
//
// Served at /robots.txt. Everything public is crawlable. Account and API
// routes are not: they have nothing worth indexing and the edit page only
// redirects signed-out visitors anyway.
export default function robots() {
  const base = (
    process.env.NEXT_PUBLIC_BASE_URL || "https://angstrom.vercel.app"
  ).replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/register",
          "/sign-in",
          "/sign-out",
          "/users/*/edit",
          "/resume",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
