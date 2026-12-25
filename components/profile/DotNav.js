// components/profile/DotNav.js
"use client";

import { useEffect, useRef, useState } from "react";

export default function DotNav({ sections }) {
  const [activeId, setActiveId] = useState(sections[0]?.id);
  const observerRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (sections.length === 0) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        // Pick the topmost visible section
        const topMost = visible.reduce((a, b) =>
          a.boundingClientRect.top < b.boundingClientRect.top ? a : b,
        );
        setActiveId(topMost.target.id);
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 },
    );

    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observerRef.current.observe(el);
    });

    return () => observerRef.current?.disconnect();
  }, [sections]);

  // If the active tab is cut off, slide the bar so it sits in the middle.
  useEffect(() => {
    const tab = listRef.current?.querySelector('[aria-current="true"]');
    if (!tab) return;
    const list = listRef.current.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    if (box.left >= list.left && box.right <= list.right) return;
    listRef.current.scrollBy({
      left: box.left + box.width / 2 - (list.left + list.width / 2),
      behavior: "smooth",
    });
  }, [activeId]);

  if (sections.length === 0) return null;

  const handleClick = (e, id) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav aria-label="Profile sections" className="sticky top-[5.75rem] z-30 mx-auto mt-14 w-fit max-w-[calc(100%-1.5rem)]">
      <ul ref={listRef} className="bg-card flex gap-1 overflow-x-auto rounded-lg border border-border p-1.5 shadow-float [scrollbar-width:none]">
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a href={`#${id}`} onClick={(e) => handleClick(e, id)} aria-current={id === activeId ? "true" : undefined}
              className={`block whitespace-nowrap rounded-lg px-5 py-2 text-sm transition ${id === activeId ? "bg-sand" : "text-muted-foreground"}`}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
