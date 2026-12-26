// "Tailor with AI": the prompt the user copies out, and the reply coming back.
import { extractJson } from "@/components/forms/ProfileForm/shared/aiImport";
import { resumeDataSchema, commas, LIMITS, SECTIONS } from "./schema";

const FENCE = "```";

// The resume plus whatever only the portfolio has, so a thin resume can be
// filled with real content. What the resume already says wins.
export function withPortfolio(base, portfolio) {
  if (!portfolio) return base;
  const add = (mine, theirs, keyOf) =>
    [...mine, ...theirs.filter((t) => !mine.some((m) => keyOf(m) === keyOf(t)))].slice(0, 30);
  const have = new Set(base.skills.flatMap((s) => commas(s.items)).map((s) => key(s)));
  const skills = base.skills.map((s) => ({ ...s }));
  for (const group of portfolio.skills) {
    const extra = commas(group.items).filter((s) => !have.has(key(s)));
    if (!extra.length) continue;
    const same = skills.find((s) => key(s.label) === key(group.label));
    if (same) same.items = [...commas(same.items), ...extra].join(", ").slice(0, LIMITS.text);
    else if (skills.length < 20) skills.push({ label: group.label, items: extra.join(", ") });
  }
  return {
    ...base,
    skills,
    experience: add(base.experience, portfolio.experience, (e) => key(e.company, e.position)),
    projects: add(base.projects, portfolio.projects, (p) => key(p.name)),
    education: base.education.length ? base.education : portfolio.education,
    achievements: base.achievements || portfolio.achievements,
  };
}

const PAGE_LINES = 50; // headings and spacing take the rest of the page

function pageStatus({ pages, full }) {
  const lines = Math.round(Math.abs(full - 1) * PAGE_LINES);
  const now = `Right now it is ${pages > 1 ? `${pages} pages, ` : ""}about ${Math.round(full * 100)}% of one page`;
  if (full > 1) return `${now}. Remove about ${lines} lines and no more.`;
  return `${now}. ${lines > 1 ? `Add about ${lines} lines.` : "Keep it that length."}`;
}

const FIT_RULES = (length) => `## Goal: exactly one full A4 page
${length ? pageStatus(length) : "Judge the length of MY RESUME first."}
- A full page is about ${PAGE_LINES} lines of up to 100 characters, including headings. Aim for ${PAGE_LINES - 2}-${PAGE_LINES}. Fewer than ${PAGE_LINES - 3} leaves a visible blank strip, which is a failure when I have material to use.
- Cut only as much as needed. After trimming, count the lines, and if you are short, put the best removed bullets or project back.
- Too long: keep the strongest and most relevant material. Cut weak projects first, then repeated or minor bullets, then shorten lines.
- Too empty: bring in more of my real projects, roles, skills and achievements from below, and explain existing work more fully (up to 5 bullets per role, 4 per project). Only expand on what the text actually says.
- Never pad. If the facts can't fill the page, leave it shorter and say in "gaps" what I could add.`;

export function generateTailorPrompt(base, job, { fit, length } = {}) {
  const { header, gaps, ...rest } = base;
  const source = { headline: header.headline, ...rest, projects: rest.projects.map(({ keep, ...p }) => p) };
  const pinned = rest.projects.filter((p) => p.keep).map((p) => `"${p.name}"`).join(", ");

  return `${fit ? "You're editing my resume to fill exactly one page." : job.trim() ? "You're tailoring my resume to one specific job." : "You're improving my resume. There is no specific job."} Be honest and specific, and write like a person.

${fit ? `${FIT_RULES(length)}\n\n` : ""}## Rules
- MY RESUME below is the only source of facts. Never invent or inflate an employer, title, date, degree, number, skill or result. Don't add a skill because the job asks for it.
- Headline: the target role, then 2-3 core technologies from MY RESUME, e.g. "Backend Developer | Java, Spring Boot, PostgreSQL". At most 70 characters. Use the job's title if there is one, otherwise a general one such as "Software Engineer". Don't list several roles or repeat the skills section.
- You may rewrite the bullets, reorder anything, and leave out what doesn't help for this job.${pinned ? `\n- Always include these projects, even if they don't match the job. They count toward any project limit: ${pinned}.` : ""}
- Keep company, position, project, institution and degree names exactly as written, so they can be matched.
- In "education", list the entries to keep. Leave out only the ones that no longer help, such as Class X.
- Use the job's own wording where my experience really is the same thing (this helps applicant tracking systems).
- Bullets: start with a verb, say what I did and why it mattered. Each one should fill a single line: aim for 90-100 characters and never go over 100, counting spaces, or it wraps to a second line. Add length only with real detail from MY RESUME, never filler.${fit ? "" : " 2-5 per role, 2-3 per project."}
- In bullets, wrap the one or two terms that matter most for this job in **double asterisks** to bold them.
${fit ? "- Strongest material first." : "- Aim for one page: at most 4 projects, strongest match first."}
- No "passionate", "results-driven", "spearheaded", "seamlessly", "robust" or "synergy".
- In "gaps", list the important requirements in the job that my resume doesn't support.

## Output
Build the resume now, in your first reply. Never ask me questions or wait for more details first. If something is missing or thin, do your best with the facts you have.
Reply with one JSON object in a ${FENCE}json block. After the block you may add up to 3 short suggestions or questions that would make the next version better.
Put those same suggestions in "gaps" too, so I can read them in my resume editor.

${FENCE}json
{
  "name": "short label for this version, e.g. Frontend Developer - Acme",
  "headline": "Role | Tech, Tech, Tech",
  "sectionOrder": ${JSON.stringify(SECTIONS)},
  "skills": [{ "label": "Languages", "items": "comma separated" }],
  "experience": [{ "company": "", "position": "", "tech": "comma separated", "bullets": ["..."] }],
  "projects": [{ "name": "", "tech": "comma separated", "bullets": ["..."] }],
  "education": [{ "institution": "", "degree": "" }],
  "achievements": ["..."],
  "gaps": ["..."]
}
${FENCE}

## MY RESUME
${FENCE}json
${JSON.stringify(source, null, 2)}
${FENCE}

## THE JOB
${job.trim() || "No specific job. Write it for the roles my headline and experience point to."}
`;
}

const text = (v, max = LIMITS.text) =>
  (typeof v === "string" ? v : Array.isArray(v) ? v.filter((x) => typeof x === "string").join("\n") : "")
    .trim()
    .slice(0, max);
const csv = (v) => (Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : "").slice(0, LIMITS.text);
const arr = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const key = (...parts) => parts.join("|").toLowerCase().replace(/[^a-z0-9|+#]/g, "");

// Turns the pasted reply into a resume. Contact details, dates, links and
// education details always come from the base resume, never from the AI, which
// can only leave education entries out. Roles and projects the base doesn't
// have are dropped and reported.
export function resumeFromAi(pasted, base) {
  const raw = extractJson(pasted);
  if (!raw || typeof raw !== "object" || !(raw.experience || raw.projects || raw.skills)) return null;

  const dropped = [];
  const match = (items, source, keyOf, edit, label) => {
    if (!Array.isArray(items)) return source;
    return arr(items).flatMap((item) => {
      const original = source.find((s) => keyOf(s) === keyOf(item));
      if (!original) {
        dropped.push(label(item));
        return [];
      }
      return [{ ...original, ...edit(item, original) }];
    });
  };

  const skills = arr(raw.skills)
    .map((s) => ({ label: text(s.label, LIMITS.line), items: csv(s.items) }))
    .filter((s) => s.items)
    .slice(0, 20);

  // Skills can be renamed or regrouped, so new ones are flagged, not removed.
  const known = new Set(
    [...base.skills.flatMap((s) => commas(s.items)), ...[...base.projects, ...base.experience].flatMap((p) => commas(p.tech))].map((s) => key(s)),
  );
  const unfamiliar = skills.flatMap((s) => commas(s.items)).filter((s) => !known.has(key(s)));

  const order = Array.isArray(raw.sectionOrder) ? raw.sectionOrder.filter((s) => SECTIONS.includes(s)) : [];

  // An entry is matched by institution and degree. A reply that matches none
  // (or has no education list) changes nothing.
  const eduKey = (e) => key(e.institution, e.degree);
  const listed = new Set(arr(raw.education).map(eduKey));
  const kept = base.education.filter((e) => listed.has(eduKey(e)));
  const education = kept.length ? kept : base.education;
  const removed = base.education.filter((e) => !education.includes(e));

  // Projects marked "keep" come back even if the reply left them out.
  const projects = match(
    raw.projects,
    base.projects,
    (p) => key(p.name),
    (p, o) => ({ tech: csv(p.tech) || o.tech, bullets: text(p.bullets, LIMITS.block) || o.bullets }),
    (p) => `project "${p.name}"`,
  );
  const has = (list, p) => list.some((x) => key(x.name) === key(p.name));
  projects.push(...base.projects.filter((p) => p.keep && !has(projects, p)));
  const leftOut = base.projects.filter((p) => !has(projects, p));

  const data = resumeDataSchema.parse({
    ...base,
    header: { ...base.header, headline: text(raw.headline, LIMITS.line) || base.header.headline },
    skills: skills.length ? skills : base.skills,
    experience: match(
      raw.experience,
      base.experience,
      (e) => key(e.company, e.position),
      (e, o) => ({ tech: csv(e.tech) || o.tech, bullets: text(e.bullets, LIMITS.block) || o.bullets }),
      (e) => `${e.position} at ${e.company}`,
    ).slice(0, 30),
    projects: projects.slice(0, 30),
    education,
    achievements: raw.achievements === undefined ? base.achievements : text(raw.achievements, LIMITS.block),
    sectionOrder: [...new Set([...order, ...SECTIONS])],
    gaps: "",
  });

  data.gaps = [
    text(raw.gaps),
    unfamiliar.length && `Check these skills, they were not in the resume you started from: ${unfamiliar.join(", ")}`,
    dropped.length && `Left out because they are not in the resume you started from: ${dropped.join("; ")}`,
    leftOut.length && `Projects left out of this version: ${leftOut.map((p) => p.name).join(", ")}`,
    removed.length && `Removed from Education: ${removed.map((e) => `${e.degree}, ${e.institution}`).join("; ")}`,
  ].filter(Boolean).join("\n").slice(0, LIMITS.text);

  return { name: text(raw.name, 80) || "Tailored resume", data };
}
