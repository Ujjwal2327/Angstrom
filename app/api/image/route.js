import prisma from "@/lib/db";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/rateLimit";

const fail = (error, status) => Response.json({ error }, { status });

export async function POST(request) {
  const email = (await auth())?.user?.email;
  if (!email) return fail("Sign in first.", 401);
  if (!(await rateLimit(`image:${email}`, 20, 600)).ok) return fail("Too many uploads. Try again later.", 429);
  const data = Buffer.from(await request.arrayBuffer());
  // Only real WebP files, which the browser produces before uploading.
  if (data.length > 600_000 || data.toString("latin1", 0, 4) !== "RIFF" || data.toString("latin1", 8, 12) !== "WEBP")
    return fail("That image could not be used.", 400);
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return fail("User not found.", 404);
  if ((await prisma.image.count({ where: { userId: user.id } })) >= 60) return fail("Image limit reached.", 400);
  const { id } = await prisma.image.create({ data: { userId: user.id, data }, select: { id: true } });
  return Response.json({ url: `/api/image/${id}` });
}
