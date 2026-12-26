"use client";
import { useEffect, useState } from "react";

const sections = ["basic info", "arrange sections", "highlights", "profiles", "skills", "experience", "projects", "education", "resume"];
const idOf = (t) => t.replace(/ /g, "-");

export default function SectionRail() {
  const [active, setActive] = useState(idOf(sections[0]));

  useEffect(() => {
    // The active section is the last one whose top has passed the upper third.
    const update = () => {
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      let current = idOf(sections[0]);
      for (const t of sections) {
        const top = document.getElementById(idOf(t))?.getBoundingClientRect().top;
        if (top !== undefined && (atEnd || top < innerHeight / 3)) current = idOf(t);
      }
      setActive(current);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);

  return (
    <nav aria-label="Sections" className="sticky top-28 hidden self-start pt-4 lg:block">
      {sections.map((t) => (
        <a key={t} href={`#${idOf(t)}`} aria-current={active === idOf(t) ? "true" : undefined}
          className={`block rounded-lg px-4 py-2 text-sm first-letter:uppercase ${active === idOf(t) ? "bg-sand text-foreground" : "text-muted-foreground hover:bg-sand/60"}`}>
          {t}
        </a>
      ))}
    </nav>
  );
}
