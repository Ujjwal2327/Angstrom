// components/profile/sections/AchievementsSection.js
//
// BUGFIX (AI / SEO fetchability): this used to render through a client-only
// Tiptap instance (dynamic(..., { ssr: false })), even though nothing here
// is ever editable in this read-only view. That meant the achievements HTML
// was ABSENT from the server-rendered page entirely and only appeared after
// a client-side mount — anything that reads the page without executing JS
// (most scrapers, and plenty of AI "fetch this URL" tools) saw nothing here.
// Read-only Tiptap never needed the DOM editor in the first place, since
// it's just displaying static HTML, so this renders that HTML directly and
// stays a plain Server Component instead. `achievements` is sanitized
// server-side before it's ever saved (see lib/sanitizeHtml.js), so it's
// safe to render as-is here.
import SectionShell from "@/components/profile/SectionShell";

export default function AchievementsSection({
  id,
  index,
  achievements,
  highlights,
  noBorder,
}) {
 if (highlights?.length) {
    return (
      <SectionShell id={id} title="Highlights">
        <div className="grid gap-y-12 md:grid-cols-3">
          {highlights.map((h) => (
            <div key={h.id} className="min-w-0 break-words px-2 md:border-l md:border-border md:px-8">
              {h.label && <p className="text-sm text-bronze-text">{h.label}</p>}
              {h.figure && <p className="mt-2 font-display text-6xl font-bold leading-none">{h.figure}</p>}
              <h3 className="mt-4 text-2xl">{h.title}</h3>
              {h.description && <p className="mt-2 leading-relaxed text-muted-foreground">{h.description}</p>}
            </div>
          ))}
        </div>
      </SectionShell>
    );
  }
  const columns = (achievements || "").split(/(?=<h2)/).filter((s) => s.trim());
  return (
    <SectionShell
      id={id}
      index={index}
      title="Highlights"
    >
      {/* Each heading becomes its own column. */}
      <div className={columns.length > 1 ? "grid gap-y-10 md:grid-cols-3 md:divide-x md:divide-border" : "text-center"}>
        {columns.map((html, i) => (
          <div key={i} className="rich-text px-2 text-lg leading-relaxed md:px-8" dangerouslySetInnerHTML={{ __html: html }} />
        ))}
      </div>
    </SectionShell>
  );
}
