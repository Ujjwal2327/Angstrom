"use client";
// Real A4 pages. Blocks are measured off screen and packed into pages, and the
// PDF prints these same pages, so what is shown is what comes out.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resumeBlocks } from "@/lib/resume/blocks";
import { fitTech } from "@/lib/resume/fit";
import { ICONS } from "./icons";

const MM = 96 / 25.4;
const PAGE_WIDTH = 210 * MM;
const CONTENT_HEIGHT = (297 - 2 * 12) * MM;

const Runs = ({ runs }) =>
  runs.map((r, i) => {
    const className = `${r.bold ? "font-bold" : ""} ${r.italic ? "italic" : ""}`;
    return r.url ? (
      <a key={i} href={r.url} className={className}>{r.text}</a>
    ) : (
      <span key={i} className={className}>{r.text}</span>
    );
  });

// Spacing is padding, not margin, so it is part of each block's measured height.
function Block({ block }) {
  const gap = block.gap ? "pt-1.5" : "";
  switch (block.type) {
    case "name":
      return <p className="text-center text-[18pt] font-bold">{block.text}</p>;
    case "headline":
      return <p className="text-center">{block.text}</p>;
    case "contacts":
      return (
        <p className="flex flex-wrap justify-center gap-x-4 pt-0.5">
          {block.items.map((c, i) => {
            const Icon = ICONS[c.icon];
            const content = (
              <>
                {Icon && <span data-icon={c.icon}><Icon aria-hidden /></span>}
                {c.text}
              </>
            );
            return c.url ? (
              <a key={i} href={c.url} className="inline-flex items-center gap-1">{content}</a>
            ) : (
              <span key={i} className="inline-flex items-center gap-1">{content}</span>
            );
          })}
        </p>
      );
    case "title":
      return (
        <div className="pb-1 pt-2.5">
          <p role="heading" aria-level={2} className="border-b border-black text-[12.5pt]">{block.text}</p>
        </div>
      );
    case "row":
      return (
        <div className={`flex justify-between gap-4 pl-3 ${gap}`}>
          <p className="min-w-0"><Runs runs={block.left} /></p>
          <p className="shrink-0 text-right"><Runs runs={block.right} /></p>
        </div>
      );
    case "bullet":
      return (
        <div className={`flex gap-2 pl-6 ${gap}`}>
          <span aria-hidden>•</span>
          <p className="min-w-0"><Runs runs={block.runs} /></p>
        </div>
      );
    default:
      return <p className={`${block.indent ? "pl-3" : ""} ${gap}`}><Runs runs={block.runs} /></p>;
  }
}

// Fills pages in order, moving a heading to the next page together with what it
// introduces. Returns block indexes per page.
function paginate(blocks, heights) {
  const pages = [[]];
  let used = 0;
  let i = 0;
  while (i < blocks.length) {
    let end = i;
    while (blocks[end].keep && end < blocks.length - 1) end++;
    const group = heights.slice(i, end + 1).reduce((a, b) => a + b, 0);
    if (used && used + group > CONTENT_HEIGHT) {
      pages.push([]);
      used = 0;
    }
    for (; i <= end; i++) {
      // Only reached when one group is taller than a whole page.
      if (used && used + heights[i] > CONTENT_HEIGHT) {
        pages.push([]);
        used = 0;
      }
      pages.at(-1).push(i);
      used += heights[i];
    }
  }
  return pages;
}

// `fitWidth`: for a page that scrolls, where a whole sheet need not fit on screen.
export default function ResumeSheet({ data, onPages, fitWidth }) {
  const outer = useRef(null);
  const measure = useRef(null);
  const [pages, setPages] = useState([]);
  const [fit, setFit] = useState(1);
  // The person's own zoom, on top of the fit. Only the resume changes size.
  const [scale, setScale] = useState(1);
  const zoomBy = (factor) => setScale((s) => Math.min(3, Math.max(0.5, s * factor)));
  const [fontsReady, setFontsReady] = useState(false);
  // Measuring text needs the browser and its fonts, so not on the first render.
  const blocks = resumeBlocks(data, fontsReady ? fitTech : undefined);

  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true));
    // On large screens a whole page fits the pane; elsewhere it fits the width.
    const pane = outer.current.parentElement;
    const resize = new ResizeObserver(() => {
      const tall = !fitWidth && matchMedia("(min-width: 1024px)").matches ? (pane.clientHeight - 40) / (297 * MM) : 1;
      setFit(Math.min(1, pane.clientWidth / PAGE_WIDTH, tall || 1));
    });
    resize.observe(pane);
    // Ctrl or Cmd + scroll, and trackpad pinch, would otherwise zoom the whole page.
    const wheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomBy(Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * 0.004));
    };
    pane.addEventListener("wheel", wheel, { passive: false });
    return () => {
      resize.disconnect();
      pane.removeEventListener("wheel", wheel);
    };
  }, []);

  useLayoutEffect(() => {
    const heights = [...measure.current.children].map((el) => el.getBoundingClientRect().height);
    const next = paginate(blocks, heights);
    setPages(next);
    onPages?.(next.length, heights.reduce((a, b) => a + b, 0) / CONTENT_HEIGHT);
  }, [data, fontsReady]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={outer} className="resume-sheet w-full text-[10.5pt] leading-[1.3] text-black wrap-anywhere">
      <div className="relative h-0 w-0 overflow-hidden print:hidden" aria-hidden inert>
        <div ref={measure} className="w-[186mm]">
          {blocks.map((block, i) => (
            <div key={i}><Block block={block} /></div>
          ))}
        </div>
      </div>

      <div className="sticky left-0 top-0 z-10 flex h-10 items-center justify-end gap-1 bg-background font-sans text-sm text-foreground print:hidden">
        <Button type="button" size="icon" variant="ghost" className="size-8" onClick={() => zoomBy(1 / 1.2)} disabled={scale <= 0.5} aria-label="Zoom out">
          <ZoomOut />
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setScale(1)} aria-label="Fit page">
          {Math.round(fit * scale * 100)}%
        </Button>
        <Button type="button" size="icon" variant="ghost" className="size-8" onClick={() => zoomBy(1.2)} disabled={scale >= 3} aria-label="Zoom in">
          <ZoomIn />
        </Button>
      </div>

      <div className="resume-pages mx-auto w-[210mm]" style={{ zoom: fit * scale }}>
        {pages.map((page, n) => (
          <div key={n}>
            {pages.length > 1 && (
              <p className="py-2 text-center text-sm text-muted-foreground print:hidden">Page {n + 1} of {pages.length}</p>
            )}
            <div className="resume-page h-[297mm] overflow-hidden bg-white p-[12mm] shadow-soft">
              {page.map((i) => blocks[i] && <Block key={i} block={blocks[i]} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
