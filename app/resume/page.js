import Link from "next/link";
import { redirect } from "next/navigation";
import { resumeFromPortfolio } from "@/lib/resume/fromPortfolio";
import ResumeList from "@/components/resume/ResumeList";
import { currentUser, listOrCreateResumes } from "@/lib/resume/server";

export const metadata = { title: "My resumes | Angstrom", robots: "noindex" };
export const dynamic = "force-dynamic";

export default async function ResumesPage() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  // Dates become strings before reaching the client component.
  const resumes = JSON.parse(JSON.stringify(await listOrCreateResumes(user)));

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-4xl">My resumes</h1>
      <p className="mb-6 mt-2 text-muted-foreground">
        Each version is its own copy, so editing one never changes your{" "}
        <Link href={`/users/${user.username}/edit`} className="text-bronze-text underline underline-offset-4">portfolio</Link>.
      </p>
      <ResumeList resumes={resumes} portfolio={resumeFromPortfolio(user)} />
    </div>
  );
}
