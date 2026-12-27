// A resume its owner made public. No sign-in needed.
import { cache } from "react";
import { notFound } from "next/navigation";
import { Lato } from "next/font/google";
import prisma from "@/lib/db";
import { resumeDataSchema } from "@/lib/resume/schema";
import PublicResume from "@/components/resume/PublicResume";
import "@/app/resume/resume.css";

const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-resume" });

export const dynamic = "force-dynamic";

// cache(): the title and the page share one query.
const getResume = cache((shareId) =>
  // The resume's own name and the job it was tailored for stay private.
  prisma.resume.findUnique({
    where: { shareId },
    select: { data: true, user: { select: { username: true } } },
  }),
);

export async function generateMetadata({ params }) {
  const { shareId } = await params;
  const resume = await getResume(shareId);
  const name = resumeDataSchema.safeParse(resume?.data).data?.header.name.trim();
  return {
    title: name ? `${name} | Resume` : "Resume | Angstrom",
    description: name ? `Resume of ${name}.` : "A resume shared on Angstrom.",
    // Not for search engines: a resume has contact details on it.
    robots: "noindex, nofollow",
  };
}

export default async function PublicResumePage({ params }) {
  const { shareId } = await params;
  const resume = await getResume(shareId);
  const parsed = resumeDataSchema.safeParse(resume?.data);
  if (!parsed.success) notFound();

  return (
    <div className={lato.variable}>
      {/* `gaps` is the owner's private note. */}
      <PublicResume data={{ ...parsed.data, gaps: "" }} username={resume.user.username} />
    </div>
  );
}
