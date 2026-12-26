import prisma from "@/lib/db";

export async function GET(_request, { params }) {
  const { id } = await params;
  const image = await prisma.image.findUnique({ where: { id }, select: { data: true } });
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(image.data, {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
