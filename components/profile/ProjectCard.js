// components/profile/ProjectCard.js
"use client";

import Loader from "@/components/ui/Loader";
import { skillLabel } from "@/lib/skillLabel";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Github, ExternalLink } from "lucide-react";

// Slightly uneven widths, cycling every 4 cards. Each takes off half the gap.
const LARGE = "sm:w-[calc(54%-0.625rem)]";
const SMALL = "sm:w-[calc(46%-0.625rem)]";
const WIDTH_PATTERN = [LARGE, SMALL, SMALL, LARGE];

export default function ProjectCard({ project, index, wide, centered }) {
  // Resolved on the server by lib/projectPreview.js. `urls` is a list of
  // images to try in order (the live site's own preview image or a
  // screenshot first, then GitHub's repo card).
  const urls = project.preview?.urls ?? [];
  const isLive = Boolean(project.preview?.isLive);

  const [attempt, setAttempt] = useState(0);
  const [imgState, setImgState] = useState("loading"); // "loading" | "loaded" | "failed"
  const imgRef = useRef(null);
  const [allSkills, setAllSkills] = useState(false);
  const cardRef = useRef(null);

  // Collapse the full skill list once the card has scrolled off screen.
  useEffect(() => {
    if (!allSkills) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setAllSkills(false);
    });
    observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, [allSkills]);
  const src = urls[attempt] ?? null;

  const hasLiveUrl = project.live_url && project.live_url !== project.code_url;
  const primaryHref = hasLiveUrl ? project.live_url : project.code_url;

  // Move on to the next image in the list, or give up and show the
  // placeholder once every image has failed.
  const handleError = () => {
    if (attempt < urls.length - 1) {
      setAttempt(attempt + 1);
      setImgState("loading");
    } else {
      setImgState("failed");
    }
  };

  // BUGFIX: this card is server-rendered, so the browser starts fetching the
  // <img> from the raw HTML before React hydrates. If the image finishes (or
  // fails) before hydration, React never sees the load/error event, and the
  // card stays on "loading" forever: skeleton visible, image at opacity-0.
  // Reading img.complete once after mount catches that case.
  useEffect(() => {
    const img = imgRef.current;
    if (!img?.complete) return;
    if (img.naturalWidth > 0) setImgState("loaded");
    else handleError();
    // handleError only reads `attempt` and `urls`, which change with `src`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  return (
    <article
      ref={cardRef}
      className={`group relative w-full ${wide ? "" : centered ? SMALL : WIDTH_PATTERN[index % 4]} flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card transition duration-500 ease-silk hover:-translate-y-1 hover:shadow-lift`}
    >
      {/* Preview image area */}
      <Link
        href={primaryHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${project.name} ${hasLiveUrl ? "live site" : "repository"}`}
        className={`relative block w-full aspect-video ${wide ? "sm:aspect-[21/9]" : "sm:aspect-auto sm:h-72 lg:h-80"} rounded-none overflow-hidden border-b border-border bg-muted`}
      >
        {/* Skeleton shimmer while image loads */}
        {imgState === "loading" && src && (
          <Loader className="absolute inset-0" />
        )}

        {src && imgState !== "failed" ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              // New key per image so a retry starts from a clean element
              key={src}
              ref={imgRef}
              src={src}
              alt={`${project.name} preview`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onLoad={() => setImgState("loaded")}
              onError={handleError}
              className={`w-full h-full object-cover object-top transition-all duration-500 group-hover:scale-[1.03] ${
                imgState === "loaded" ? "opacity-100" : "opacity-0"
              }`}
            />
            {/* Dark mode only: a light card colour washes out the image. */}
            <div className="absolute inset-0 hidden bg-gradient-to-t from-card/80 via-transparent to-transparent pointer-events-none dark:block" />
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <span className="diamond opacity-60" />
            <span className="text-sm">Preview unavailable</span>
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors duration-300 pointer-events-none" />
      </Link>

      {/* Card body */}
      <div className="relative p-5 sm:p-6 flex-1 flex flex-col min-w-0">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h3 className="text-2xl break-words">
            {project.name}
          </h3>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed flex-1">
          {project.about}
        </p>

        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 mt-4 pt-4 border-t border-border/60">
          {/* Skill tags */}
          {project.skills?.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 min-w-0">
              {project.skills.slice(0, allSkills ? undefined : 5).map((skill) => (
                <span
                  key={skill}
                  className="text-xs text-muted-foreground"
                >
                  {skillLabel(skill)}
                </span>
              ))}
              {project.skills.length > 5 && (
                <button
                  type="button"
                  onClick={() => setAllSkills(!allSkills)}
                  aria-expanded={allSkills}
                  className="cursor-pointer text-xs text-bronze-text underline underline-offset-4"
                >
                  {allSkills ? "Show less" : `+${project.skills.length - 5}`}
                </button>
              )}
            </div>
          )}

          {/* Action links */}
          <div className="flex gap-1.5 flex-shrink-0 ml-auto">
            {project.code_url && (
              <Link
                href={project.code_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-sand"
                aria-label={`${project.name} source code on GitHub`}
              >
                <Github size={13} />
              </Link>
            )}
            {hasLiveUrl && (
              <Link
                href={project.live_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-sand"
                aria-label={`${project.name} live demo`}
              >
                <ExternalLink size={13} />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
