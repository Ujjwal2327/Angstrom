// components/profile/ProjectsGrid.js
"use client";

import { useMemo, useState } from "react";
import ProjectCard from "@/components/profile/ProjectCard";

export default function ProjectsGrid({ projects }) {
  const categories = useMemo(() => {
    const seen = new Set();
    projects.forEach((p) => {
      if (p.category?.trim()) seen.add(p.category.trim());
    });
    return [...seen];
  }, [projects]);

  // A filter only earns its place once picking a category would actually
  // change what's shown — i.e. at least one category covers *some* but not
  // *all* projects. Covers both "2 different named categories" and the more
  // common case: a single category (e.g. "Client Work") on some projects
  // with the rest left untagged. If every project shares that one category
  // (or none do), every pill would show the same thing as "All" — nothing
  // worth filtering yet.
  const showFilter = useMemo(
    () =>
      categories.some(
        (cat) =>
          projects.filter((p) => p.category?.trim() === cat).length <
          projects.length,
      ),
    [categories, projects],
  );
  const [activeCategory, setActiveCategory] = useState("all");

  const visibleProjects =
    !showFilter || activeCategory === "all"
      ? projects
      : projects.filter((p) => p.category?.trim() === activeCategory);

  return (
    <div>
      {showFilter && (
        <div
          role="tablist"
          aria-label="Filter projects by category"
          className="mb-10 flex flex-wrap justify-center gap-2"
        >
          {["all", ...categories].map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat)}
                className={`cursor-pointer rounded-lg border px-5 py-2 text-sm capitalize transition ${
                  isActive
                    ? "surface-satin border-transparent"
                    : "text-muted-foreground border-border hover:text-foreground hover:bg-muted/50"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-4 sm:gap-5 min-w-0">
        {visibleProjects.map((project, i) => (
          <ProjectCard
            key={project.id}
            project={project}
            index={i}
            // A single project takes the full row. A leftover last card (the
            // weakest one) stays small and sits in the middle.
            wide={visibleProjects.length === 1}
            centered={visibleProjects.length > 1 && i === visibleProjects.length - 1 && visibleProjects.length % 2 === 1}
          />
        ))}
      </div>
    </div>
  );
}
