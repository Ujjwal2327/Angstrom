import { renderPdf } from "@/lib/resume/renderPdf";
import { reply, withUser } from "@/lib/resume/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_LENGTH = 3_000_000;

export const POST = withUser(async (request) => {
  const { html } = (await request.json().catch(() => null)) || {};
  if (typeof html !== "string" || !html || html.length > MAX_LENGTH) {
    return reply({ error: "Couldn't read the resume." }, 400);
  }
  try {
    const pdf = await renderPdf(html);
    return new Response(pdf, { headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" } });
  } catch (error) {
    if (error.code === "BUSY") return reply({ error: "The PDF service is busy. Try again in a moment." }, 503);
    throw error;
  }
});
