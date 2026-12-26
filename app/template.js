"use client";
import { useEffect, useRef } from "react";

// Fades each page in, and reveals lower sections once as they scroll into view.
export default function Template({ children }) {
  const ref = useRef(null);

  // Remember how the person is interacting, so outlines only show for keyboards.
  useEffect(() => {
    const root = document.documentElement;
    const pointer = () => root.setAttribute("data-pointer", "");
    const keyboard = (e) => e.key === "Tab" && root.removeAttribute("data-pointer");
    addEventListener("pointerdown", pointer, true);
    addEventListener("keydown", keyboard, true);
    return () => {
      removeEventListener("pointerdown", pointer, true);
      removeEventListener("keydown", keyboard, true);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const known = new WeakSet();
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        seen.unobserve(e.target);
        e.target.animate(
          [{ opacity: 0, translate: "0 24px" }, { opacity: 1, translate: "0 0" }],
          { duration: 600, easing: "cubic-bezier(.22,1,.36,1)" },
        );
      }
    });
    const scan = () =>
      ref.current.querySelectorAll("section, footer").forEach((el) => {
        if (known.has(el)) return;
        known.add(el);
        if (el.getBoundingClientRect().top >= window.innerHeight) seen.observe(el);
      });
    scan();
    // Editors mutate the DOM on every keystroke: scan at most once per frame.
    let frame = 0;
    const added = new MutationObserver(() => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        scan();
      });
    });
    added.observe(ref.current, { childList: true, subtree: true });
    return () => {
      seen.disconnect();
      added.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="animate-fade-in">
      {children}
    </div>
  );
}
