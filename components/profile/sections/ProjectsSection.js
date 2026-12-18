// components/profile/sections/ProjectsSection.js
//
// Async Server Component: it resolves each project's preview image on the
// server (see lib/projectPreview.js) and hands the finished list to the grid.
// Previews come from Redis in the normal case, so this adds no visible delay.
import SectionShell from "@/components/profile/SectionShell";
import ProjectsGrid from "@/components/profile/ProjectsGrid";
import { attachProjectPreviews } from "@/lib/projectPreview";

export default async function ProjectsSection({
  id,
  index,
  projects,
  noBorder,
}) {
  const projectsWithPreviews = await attachProjectPreviews(projects);

  return (
    <SectionShell
      id={id}
      index={index}
      title="proof of work"
      was="projects"
      noBorder={noBorder}
    >
      <ProjectsGrid projects={projectsWithPreviews} />
    </SectionShell>
  );
}
