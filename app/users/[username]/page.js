// app/users/[username]/page.js
import { getUserByEmail, getUserByUsername } from "@/action/user";
import { auth } from "@/auth";
import { getSharedResume } from "@/lib/resume/shared";
import { notFound } from "next/navigation";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { defaultSectionOrder } from "@/constants";
import ProfileHero from "@/components/profile/ProfileHero";
import DotNav from "@/components/profile/DotNav";
import AchievementsSection from "@/components/profile/sections/AchievementsSection";
import ExperienceSection from "@/components/profile/sections/ExperienceSection";
import ProjectsSection from "@/components/profile/sections/ProjectsSection";
import EducationSection from "@/components/profile/sections/EducationSection";
import SkillsSection from "@/components/profile/sections/SkillsSection";
import FooterCta from "@/components/profile/FooterCta";
import { buildProfileJsonLd } from "@/lib/buildProfileJsonLd";
import { resumeHref } from "@/lib/resume/client";
import "@/app/landing.css";

export async function generateMetadata({ params }) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);
  // Shares its lookup with the page below, so this adds no extra query.
  const user = await getUserByUsername(username);
  if (!user) return { title: "Profile not found | Angstrom" };

  const name =
    [user.firstname, user.lastname].filter(Boolean).join(" ") || user.username;
  const title = `${name} | Developer Portfolio`;
  // Search results and link previews show about 160 characters.
  const about = user.about?.replace(/\s+/g, " ").trim();
  const description = !about
    ? `Projects, experience and skills of ${name}.`
    : about.length > 160
      ? `${about.slice(0, 157).replace(/\s+\S*$/, "")}...`
      : about;
  const url = `/users/${encodeURIComponent(user.username)}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    twitter: { card: "summary_large_image" },
    openGraph: {
      type: "profile",
      siteName: "Angstrom",
      url,
      title,
      description,
    },
  };
}

// Maps each reorderable section id to a function that renders it with the
// right data plucked off `user`. The 5 components don't all take a prop
// shaped the same way (achievements is a single HTML string; the rest are
// arrays), so this is the one place that knows how to translate
// "section id" -> "rendered component". `key` is set explicitly here
// (rather than spread through a props object) so it's always attached the
// normal, unambiguous way.
const SECTION_RENDERERS = {
  achievements: (user, id, index, noBorder) => (
    <AchievementsSection
      key={id}
      id={id}
      index={index}
      noBorder={noBorder}
      achievements={user.achievements}
      highlights={user.highlights}
    />
  ),
  experience: (user, id, index, noBorder) => (
    <ExperienceSection
      key={id}
      id={id}
      index={index}
      noBorder={noBorder}
      experience={user.experience}
    />
  ),
  projects: (user, id, index, noBorder) => (
    <ProjectsSection
      key={id}
      id={id}
      index={index}
      noBorder={noBorder}
      projects={user.projects}
    />
  ),
  education: (user, id, index, noBorder) => (
    <EducationSection
      key={id}
      id={id}
      index={index}
      noBorder={noBorder}
      education={user.education}
    />
  ),
  skills: (user, id, index, noBorder) => (
    <SkillsSection
      key={id}
      id={id}
      index={index}
      noBorder={noBorder}
      skills={user.skills}
    />
  ),
};

export default async function UserPage({ params }) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);

  // Parallel fetch: don't wait for auth before starting the profile lookup.
  const session = await auth();
  const [viewer, [user, shared]] = await Promise.all([
    getUserByEmail(session?.user?.email),
    getUserByUsername(username).then(async (found) => [
      found,
      // The resume the owner chose to show, if any. A failure only hides the button.
      found && (await getSharedResume(found.id).catch(() => null)),
    ]),
  ]);

  if (!user) notFound();

  const isOwner = username === viewer?.username;

  // Whatever order the owner dragged these into on their edit page. Falls
  // back to the default (education last) for anyone who hasn't touched the
  // control yet, and self-heals if a saved order is ever missing an id —
  // see action/user.js's normalizeSectionOrder for the same guard server-side.
  const order =
    Array.isArray(user.sectionOrder) &&
    user.sectionOrder.length === defaultSectionOrder.length &&
    defaultSectionOrder.every((id) => user.sectionOrder.includes(id))
      ? user.sectionOrder
      : defaultSectionOrder;

  const hasContent = {
    achievements: Boolean(user.highlights?.length || user.achievements?.trim()),
    experience: Boolean(user.experience?.length),
    projects: Boolean(user.projects?.length),
    education: Boolean(user.education?.length),
    skills: Boolean(user.skills?.length),
  };

  // A section with nothing in it (e.g. "changelog" for someone just
  // starting out) simply never renders — no empty section, no dot in the
  // nav, nothing that reads as "this person is missing something."
  const visibleSections = order.filter((id) => hasContent[id]);

  const dotNavSections = visibleSections.map((id) => ({
    id,
    label: { achievements: "Highlights", experience: "Experience", projects: "Projects", skills: "Stack", education: "Education" }[id],
  }));

  const jsonLd = buildProfileJsonLd(user);
  // `<` is escaped so a "</script>" inside any user-controlled field (about,
  // achievements, a project description, ...) can't prematurely close this
  // script tag — \u003c is a valid JSON escape, so the block still parses
  // identically once the browser reads it back out as JSON-LD.
  const jsonLdString = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  return (
    <div data-landing className="-m-10 overflow-x-clip pt-10">
      {/* Machine-readable summary of this whole page — see
          lib/buildProfileJsonLd.js. Lets anything that fetches this URL read
          the full profile from one parseable object instead of needing to
          run this page's JS or infer content from layout. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString }}
      />

      <ProfileHero
        user={user}
        isOwner={isOwner}
        // The owner goes to the editor; visitors get the read-only public page.
        resumeHref={shared && (isOwner ? resumeHref(shared.id) : `/r/${shared.shareId}`)}
        isCreator={user.username === process.env.MY_USERNAME}
      />

      <DotNav sections={dotNavSections} />

      {visibleSections.length === 0 ? (
        <div className="mx-auto max-w-md px-5 py-28 text-center">
          <span className="diamond" />
          <h2 className="mt-5 text-3xl sm:text-4xl">This page is just getting started</h2>
          <p className="mt-3 text-muted-foreground">
            {isOwner
              ? "Add your work, experience and skills to fill it in."
              : "Check back soon for projects and experience."}
          </p>
          {isOwner && (
            <Link href={`/users/${user.username}/edit`} className={`${buttonVariants()} mt-8`}>
              Edit portfolio
            </Link>
          )}
        </div>
      ) : (
        visibleSections.map((id, i) =>
          SECTION_RENDERERS[id](
            user,
            id,
            String(i + 1).padStart(2, "0"),
            i === visibleSections.length - 1,
          ),
        )
      )}

      <FooterCta
        email={user.showEmail ? user.email : null}
        profiles={user.profiles}
      />
    </div>
  );
}
