// Turns resume data into a flat list of blocks. The preview, the PDF and the
// Word file are all drawn from this list, so they always hold the same content.
// `keep` means: don't end a page right after this block.
import { lines, commas } from "./schema";
import { profileFor, siteOf } from "./sites";

const TITLES = {
  experience: "Experience",
  projects: "Projects",
  skills: "Technical Skills",
  achievements: "Achievements",
  education: "Education",
};

// "a **b** c" becomes plain and bold runs.
const rich = (text, style = {}) =>
  text.split("**").map((part, i) => ({ ...style, text: part, bold: style.bold || i % 2 === 1 })).filter((r) => r.text);

const href = (url) => (/^(https?:|mailto:|tel:)/i.test(url) ? url : `https://${url}`);

function contacts({ phone, email, location, profiles }) {
  return [
    phone && { icon: "phone", text: phone, url: `tel:${phone.replace(/[^+\d]/g, "")}` },
    email && { icon: "email", text: email, url: `mailto:${email}` },
    location && { icon: "location", text: location },
    ...profiles
      .filter((p) => p.text.trim() || p.url.trim())
      .map((p) => {
        const url = p.url.trim();
        const { text } = p.text.trim() ? p : profileFor(url);
        return url ? { icon: siteOf(url), text, url: href(url) } : { text };
      }),
  ].filter(Boolean);
}

const dates = (e) => [e.start, e.end].filter(Boolean).join(" – ");
const bullets = (text) => lines(text).map((l) => ({ type: "bullet", runs: rich(l.replace(/^(•|-|\*(?!\*))\s*/, "")) }));

// Heading rows stay with what follows them.
function entry(head, list) {
  const rows = head.filter((r) => r.left.length || r.right.length);
  return [...rows.map((r) => ({ type: "row", ...r, keep: list.length > 0 })), ...list].map((b, i) =>
    i === 0 ? { ...b, gap: true } : b,
  );
}

const SECTION = {
  experience: (d) =>
    d.experience.flatMap((e) =>
      entry(
        [
          { left: rich(e.company, { bold: true, url: e.url ? href(e.url) : undefined }), right: rich(dates(e)) },
          {
            left: rich([e.position, commas(e.tech).join(", ")].filter(Boolean).join(" – "), { italic: true }),
            right: rich(e.location, { italic: true }),
          },
        ],
        bullets(e.bullets),
      ),
    ),
  // `fit` trims a project's skills to what goes on its one heading line.
  projects: (d, fit) =>
    d.projects.flatMap((p) => {
      const link = (url, label) => url && { text: label, url: href(url) };
      const found = [
        link(p.url !== p.code && p.url, "Live"),
        link(p.code, "Code"),
      ].filter(Boolean);
      const right = found.flatMap((l, i) => (i ? [{ text: " | " }, l] : [l]));
      const all = commas(p.tech);
      const tech = (fit ? fit(p.name, all, right.map((r) => r.text).join("")) : all).join(", ");
      return entry(
        [
          {
            left: [...rich(p.name, { bold: true }), ...(tech ? [{ text: " | " }, { text: tech, italic: true }] : [])],
            right,
          },
        ],
        bullets(p.bullets),
      );
    }),
  skills: (d) =>
    d.skills
      .filter((s) => commas(s.items).length)
      .map((s) => ({
        type: "text",
        indent: true,
        runs: [...(s.label ? [{ text: `${s.label}: `, bold: true }] : []), ...rich(commas(s.items).join(", "))],
      })),
  achievements: (d) => bullets(d.achievements),
  education: (d) =>
    d.education.flatMap((e) =>
      entry(
        [
          { left: rich(e.institution, { bold: true }), right: rich(dates(e)) },
          {
            left: rich([e.degree, e.specialization].filter(Boolean).join(": "), { italic: true }),
            right: rich(e.score, { italic: true }),
          },
        ],
        [],
      ).map((b, i) => (i === 0 ? { ...b, keep: true } : b)),
    ),
};

export function resumeBlocks(data, fit) {
  const { header } = data;
  return [
    { type: "name", text: header.name, keep: true },
    header.headline && { type: "headline", text: header.headline, keep: true },
    { type: "contacts", items: contacts(header) },
    ...data.sectionOrder.flatMap((id) => {
      const body = SECTION[id](data, fit);
      return body.length ? [{ type: "title", text: TITLES[id], keep: true }, ...body] : [];
    }),
  ].filter(Boolean);
}
