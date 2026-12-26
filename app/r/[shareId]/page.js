// A resume its owner made public. No sign-in needed.
import { notFound } from "next/navigation";
import { Lato } from "next/font/google";
import prisma from "@/lib/db";
import { resumeDataSchema } from "@/lib/resume/schema";
import PublicResume from "@/components/resume/PublicResume";
import "@/app/resume/resume.css";

const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-resume" });

// Not for search engines: a resume has contact details on it.
export const metadata = { title: "Resume | Angstrom", robots: "noindex, nofollow" };
export const dynamic = "force-dynamic";

export default async function PublicResumePage({ params }) {
  const { shareId } = await params;
  // The resume's own name and the job it was tailored for stay private.
  const resume = await prisma.resume.findUnique({
    where: { shareId },
    select: { data: true, user: { select: { username: true } } },
  });
  const parsed = resumeDataSchema.safeParse(resume?.data);
  if (!parsed.success) notFound();

  return (
    <div className={lato.variable}>
      {/* `gaps` is the owner's private note. */}
      <PublicResume data={{ ...parsed.data, gaps: "" }} username={resume.user.username} />
    </div>
  );
}
