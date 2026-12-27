// app/users/[username]/edit/page.js

import { getUserByEmail } from "@/action/user";
import { auth } from "@/auth";
import ProfileForm from "@/components/forms/ProfileForm/ProfileForm";
import Link from "next/link";
import SectionRail from "@/components/forms/ProfileForm/shared/SectionRail";
import { attachProjectPreviews } from "@/lib/projectPreview";
import { redirect } from "next/navigation";
import { listResumes } from "@/lib/resume/server";

export async function generateMetadata({ params }) {
  const { username } = await params;
  return {
    title: `Edit Portfolio | Angstrom`,
    description: `Update ${decodeURIComponent(username)}'s Angstrom portfolio.`,
  };
}

export default async function UserEditPage({ params }) {
  // Next.js 16: sync params access is fully removed — always await.
  const { username: rawUsername } = await params;
  const username = decodeURIComponent(rawUsername);

  const session = await auth();
  const user = await getUserByEmail(session?.user?.email);

  // BUGFIX: this was permanentRedirect (HTTP 308). Browsers cache a 308 for
  // this URL, so someone who opened this edit page while signed out, or on
  // another person's profile, could keep being sent to the public page even
  // after signing in as the right user. redirect() sends a temporary
  // redirect that is never cached.
  if (username !== user?.username) redirect(`/users/${rawUsername}`);

  // Only what the resume picker shows. A failure only affects that section.
  const resumesPromise = listResumes(user)
    .then((list) =>
      list.map(({ id, name, data, shareId, onPortfolio, updatedAt }) => ({
        id,
        name,
        shareId,
        onPortfolio,
        headline: data.header.headline,
        updatedAt: updatedAt.toISOString(),
      })),
    )
    .catch(() => null);

  const [resumes, projects] = await Promise.all([
    resumesPromise,
    attachProjectPreviews(user.projects ?? []),
  ]);

  return (
    // BUGFIX: this was `-m-10`, which cancels the parent layout's `p-10` on
    // every side — including top. But the parent's top padding is actually
    // `pt-14` (56px, sized to clear the fixed navbar), not `p-10`'s 40px.
    // Canceling it by the wrong amount left only a 16px gap above this div,
    // so the sticky header below (which starts right at the top of this
    // div) rendered 16px under the 56px-tall fixed navbar — i.e. the
    // navbar's higher z-index just painted over the top of it.
    // `-mx-10 -mb-10` still gives the full-bleed edges this page wants
    // left/right/bottom, but leaves the top padding untouched so content
    // starts exactly where the navbar ends.
    <div className="-mx-10 -mb-10">
      <header className="mx-auto max-w-[1200px] px-5 pt-6 pb-10 text-center sm:px-8">
        <span className="diamond" />
        <h1 className="mt-5 text-4xl sm:text-6xl">Edit your portfolio</h1>
        <div className="mt-5 flex flex-wrap justify-center gap-x-7 gap-y-4">
          <Link href={`/users/${user.username}`} className="border-b border-bronze pb-1 text-bronze-text">
            View @{user.username} live
          </Link>
          {/* A plain link: the API replies with a file download. */}
          <a href="/api/user/export" className="border-b border-bronze pb-1 text-bronze-text">
            Export my data
          </a>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1200px] gap-12 px-5 pb-24 sm:px-8 lg:grid-cols-[11rem_1fr]">
        <SectionRail />
        <div className="min-w-0">
          <ProfileForm
            user={user}
            resumes={resumes}
            previews={Object.fromEntries(
              projects.map((p) => [
                `${p.code_url}|${p.live_url}`,
                p.preview.urls.filter((u) => u !== p.image),
              ]),
            )}
          />
        </div>
      </div>
    </div>
  );
}
