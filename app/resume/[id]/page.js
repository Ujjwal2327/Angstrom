import { notFound, redirect } from "next/navigation";
import ResumeEditor from "@/components/resume/ResumeEditor";
import { Lato } from "next/font/google";
import prisma from "@/lib/db";
import { currentUser } from "@/lib/resume/server";
import { resumeFromPortfolio, upgradeSaved } from "@/lib/resume/fromPortfolio";
import "../resume.css";

const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-resume" });

export const metadata = { title: "Edit resume | Angstrom", robots: "noindex" };
export const dynamic = "force-dynamic";

export default async function ResumePage({ params }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/sign-in");

  // Old links that carry the user id move to the short address.
  if (id === `default-${user.id}`) redirect("/resume/default");

  const resume = await prisma.resume.findFirst({
    where: { id: id === "default" ? `default-${user.id}` : id, userId: user.id },
    select: { id: true, name: true, data: true, shareId: true, onPortfolio: true },
  });
  if (!resume && id === "default") redirect("/resume");
  if (!resume) notFound();

  const data = upgradeSaved(resume.data, user);

  return (
    <div className={lato.variable}>
      <ResumeEditor key={resume.id} resume={{ ...resume, data }} portfolio={resumeFromPortfolio(user, data)} />
    </div>
  );
}
