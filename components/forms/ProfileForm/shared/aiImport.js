// components/forms/ProfileForm/shared/aiImport.js
//
// Everything the "Import with AI" feature needs that isn't UI:
//   - generateAiImportPrompt(user)              -> the text the user copies out
//   - extractJson(text)                         -> pulls JSON out of whatever came back
//   - normalizeAiResult(raw, currentValues, email) -> turns that into a safe, form-shaped object
//
// Kept in one file since all three only ever get used together, from AiImportDialog.js.

import { getFormDefaultValues } from "./getFormDefaultValues";
import { profiles as knownProfiles, defaultSectionOrder } from "@/constants";

// Using a constant instead of literal backticks lets the big template
// literal below stay a single ordinary string — no escaping to track.
const FENCE = "```";

// ── 1. Prompt generation ────────────────────────────────────────────────────

export function generateAiImportPrompt(user) {
  const current = getFormDefaultValues(user);
  const profileKeys = Object.keys(knownProfiles).join(", ");
  // Only what the AI is asked to rewrite. Account details (email, username,
  // picture, privacy setting) and upload paths never leave the app.
  const { email, username, pic, showEmail, achievements, ...content } = current;
  const currentJson = JSON.stringify(
    {
      ...content,
      projects: content.projects.map(({ order, image, ...p }) => p),
      experience: content.experience.map(({ order, ...e }) => e),
      education: content.education.map(({ order, ...e }) => e),
    },
    null,
    2,
  );

  return `You're helping optimize a developer's professional portfolio. Be thorough, be honest, and write like a sharp human, not like an AI.

## What to do

1. Read CURRENT PROFILE and MY LINKS & EXTRA INFO at the end.
2. Open every link you can reach: repos, live sites, coding profiles, resume, personal site. Read the actual code and dependency files, not just READMEs or project names.
3. Write each project description in 2-4 sentences, in this order:
   - Sentence 1: what it is, who it's for, and the main thing that sets it apart. A stranger should understand the project from this sentence alone.
   - Next: the real use case. What problem does it solve, or what does it replace? What can someone do with it, start to finish?
   - Last (optional): one concrete detail worth knowing.
   Use plain words. Don't open with a teaser or an implementation detail, and don't just list features. No framework, library or tool names here; those go in "skills".
4. Check every claim against the code, including claims already in my current descriptions (counts, limits, quality levels, "works offline", "demo doesn't work"). Fix what's wrong and tell me what you changed.
5. Build the skills list from the current list, the repos, and my resume. Merge duplicates and order by strongest / most used.
6. If you can't open a link, don't guess. Say so in one line and leave that part unchanged. If a project has no repo or its code is private, leave code_url empty. Never fill it with a placeholder such as my GitHub profile.
7. Order projects from strongest to weakest. The page shows them in groups of four where #1 and #4 get wide cards (then #5 and #8, and so on), so put the strongest at #1 and another strong one at #4.
8. Tell me about anything broken or risky you notice, such as exposed keys or a dead live demo.
9. Set "sectionOrder" so a recruiter sees my strongest, most relevant evidence first. Experience usually leads if it is recent and substantial, projects if they say more than my work history. Education goes near the top only for students and new graduates. Highlights ("achievements") go high only if they are strong. In your note, say why you chose this order. "skills" is the skills section.

## Highlights

A highlight is a specific achievement that someone else could check: a contest rank or rating, a hackathon or competition placing, an award or scholarship, a certification, a publication, merged contributions to other people's projects, or a measured result (users, speed, money or time saved).

- Every highlight needs proof: a page you actually opened, my resume, or my notes below. In your note, say where each one came from.
- These are NOT highlights: skills or tools I use, job titles, a description of a project, a degree or school marks already under education, raw activity (repo, commit or follower counts, streaks) unless it is clearly exceptional, and praise like "fast learner".
- "figure" is only the number or rank ("1850+", "1st", "Top 5%"), copied exactly from the source. Never estimate, round up or turn a guess into a number. Leave it blank if there is none.
- "label" is the kind of achievement, "title" says what the figure is, and "description" is one sentence of context that doesn't just repeat them.
- Length limits: label 60, figure 20, title 80, description 300 characters. At most 9, strongest first; 3 good ones are better than 9 weak ones.
- Check my current highlights the same way. Fix what's wrong, drop what isn't a real achievement, and tell me why. If you can't verify one that I wrote, keep it unchanged and say so.
- If nothing qualifies, leave the "highlights" field out. Never invent one to fill the space.

If I ask for a follow-up change, change only what I asked for and keep the rest word for word.

## How to write

- Everything must be true. Never invent a number, company, technology or result. If unsure, say less.
- Sell the work, but with specifics, not adjectives.
- No "passionate", "results-driven", "spearheaded", "seamlessly", "robust", "cutting-edge", "dynamic" or "synergy".
- Don't start every description the same way.

Example:
  Weak: "Lose signal and it keeps going."
  Good: "A free shop-management app for small businesses that keeps working when the signal drops. It replaces the paper ledger: track who owes what, raise invoices and send payment reminders."

## Output format

Return one JSON object in a ${FENCE}json block, with at most a short note above it.

- If you include an array field, include every item in it. Leave out any field you aren't changing.

${FENCE}json
{
  "firstname": "string",
  "lastname": "string",
  "about": "one or two short first-person sentences",
  "sectionOrder": ${JSON.stringify(defaultSectionOrder)},
  "highlights": [
    { "label": "e.g. Hackathons", "figure": "optional, e.g. 1st", "title": "required", "description": "one sentence" }
  ],
  "profiles": { "platform": "handle only, never a URL" },
  "skills": ["1-30 characters each"],
  "experience": [
    { "company": "", "company_url": "company website, or empty", "position": "", "start": "Jan 2023", "end": "blank if present", "about": "1-3 sentences, impact first" }
  ],
  "projects": [
    { "name": "", "code_url": "repo URL; empty if private or none", "live_url": "live URL; required if code_url is empty", "category": "e.g. Client Work or Independent; blank if unclear", "skills": ["subset of top-level skills"], "about": "as described in step 3" }
  ],
  "education": [
    { "institution": "", "degree": "", "specialization": "", "score": "", "start": "", "end": "" }
  ]
}
${FENCE}

Valid "profiles" keys, only for platforms I gave a link or handle for: ${profileKeys}.

## CURRENT PROFILE

${FENCE}json
${currentJson}
${FENCE}

## MY LINKS & EXTRA INFO

<paste links, resume and notes here: projects to add or remove, and the repo link for each new project>
`;
}

// ── 2. Pulling JSON back out of whatever the AI replied with ───────────────

export function extractJson(text) {
  if (!text || !text.trim()) return null;

  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenceMatch ? fenceMatch[1] : text).trim();

  try {
    return JSON.parse(candidate);
  } catch {
    // Fall through to brace-scanning below — the AI likely added a note
    // around the JSON despite being asked to keep it outside the fence.
  }

  const start = candidate.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escapeNext = false;

  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];

    if (escapeNext) {
      escapeNext = false;
      continue;
    }
    if (ch === "\\") {
      escapeNext = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(candidate.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

// ── 3. Normalizing into a safe, form-shaped object ──────────────────────────

const toStr = (v, fallback = "") => (typeof v === "string" ? v : fallback);
const toArr = (v, fallback = []) => (Array.isArray(v) ? v : fallback);

function normalizeSkills(arr) {
  return toArr(arr)
    .filter((s) => typeof s === "string" && s.trim())
    .map((s) => s.trim().slice(0, 30));
}

// Same limits as formSchema, so an import can never block saving. Entries
// without a title are dropped, since the form requires one.
function normalizeHighlights(arr) {
  const cut = (v, max) => toStr(v).trim().slice(0, max);
  return toArr(arr)
    .map((h) => ({
      label: cut(h?.label, 60),
      figure: cut(h?.figure, 20),
      title: cut(h?.title, 80),
      description: cut(h?.description, 300),
    }))
    .filter((h) => h.title)
    .slice(0, 9);
}

function normalizeProfiles(obj) {
  if (!obj || typeof obj !== "object") return {};
  return Object.keys(knownProfiles).reduce((acc, key) => {
    const val = obj[key];
    if (typeof val !== "string" || !val.trim()) return acc;
    const base = knownProfiles[key].base_url;
    const trimmed = val.trim();
    // Defensive: if the AI pasted the full URL instead of just the handle, strip it.
    acc[key] = trimmed.startsWith(base) ? trimmed.slice(base.length) : trimmed;
    return acc;
  }, {});
}

// Unknown and repeated ids are ignored. Sections the reply left out keep their
// current order, after the ones it listed.
function normalizeSectionOrder(order, current) {
  const listed = toArr(order).filter((id) => defaultSectionOrder.includes(id));
  return [...new Set([...listed, ...current])];
}

function normalizeExperience(arr, current = []) {
  return toArr(arr).map((e, i) => ({
    order: i,
    company: toStr(e?.company),
    // A reply without the field keeps the link already saved for that company.
    company_url: toStr(e?.company_url, current.find((c) => c.company === e?.company)?.company_url || ""),
    position: toStr(e?.position),
    start: toStr(e?.start),
    end: toStr(e?.end),
    about: toStr(e?.about),
  }));
}

function normalizeProjects(arr) {
  return toArr(arr).map((p, i) => ({
    order: i,
    name: toStr(p?.name),
    code_url: toStr(p?.code_url),
    live_url: toStr(p?.live_url) || toStr(p?.code_url),
    category: toStr(p?.category),
    skills: normalizeSkills(p?.skills),
    about: toStr(p?.about),
  }));
}

function normalizeEducation(arr) {
  return toArr(arr).map((e, i) => ({
    order: i,
    institution: toStr(e?.institution),
    degree: toStr(e?.degree),
    specialization: toStr(e?.specialization),
    score: toStr(e?.score),
    start: toStr(e?.start),
    end: toStr(e?.end),
  }));
}

// currentValues = getFormDefaultValues(user), captured when the dialog opened.
// Used as the fallback for anything the AI's JSON left out, and as the
// source of truth for the handful of fields we never trust an AI reply for.
export function normalizeAiResult(raw, currentValues, realEmail) {
  const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};

  return {
    ...currentValues,
    email: realEmail,
    username: currentValues.username,
    pic: currentValues.pic,
    firstname: toStr(r.firstname, currentValues.firstname),
    lastname: toStr(r.lastname, currentValues.lastname),
    about: toStr(r.about, currentValues.about),
    sectionOrder: normalizeSectionOrder(r.sectionOrder, currentValues.sectionOrder),
    // An empty reply keeps what's there rather than wiping it.
    highlights: normalizeHighlights(r.highlights).length
      ? normalizeHighlights(r.highlights)
      : currentValues.highlights,
    profiles: r.profiles
      ? normalizeProfiles(r.profiles)
      : currentValues.profiles,
    skills: r.skills ? normalizeSkills(r.skills) : currentValues.skills,
    experience: r.experience
      ? normalizeExperience(r.experience, currentValues.experience)
      : currentValues.experience,
    projects: r.projects
      ? normalizeProjects(r.projects).map((p) => ({
          ...p,
          image: currentValues.projects.find((c) => c.name === p.name || (p.code_url && c.code_url === p.code_url))?.image || "",
        }))
      : currentValues.projects,
    education: r.education
      ? normalizeEducation(r.education)
      : currentValues.education,
  };
}
