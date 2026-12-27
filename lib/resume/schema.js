// The shape of Resume.data, shared by the editor, the API and the AI import.
// Lists that people type freely are plain strings: `bullets` and `achievements` are one
// per line, `items` and `tech` are comma separated.
import { z } from "zod";
import { profileFor } from "./sites";

export const MAX_RESUMES = 30;
export const SECTIONS = ["experience", "projects", "skills", "achievements", "education"];

export const LIMITS = { line: 200, url: 300, text: 1500, block: 3000 };

const str = (max = LIMITS.line) => z.string().max(max).default("");
// A link that could run code or open a local file is blanked. Plain ones such
// as "github.com/me" stay as typed.
const link = () =>
  str(LIMITS.url).transform((v) => (/^(javascript|data|vbscript|file):/i.test(v.replace(/[\u0000-\u0020]/g, "")) ? "" : v));
const list = (shape, max) => z.array(z.object(shape)).max(max).default([]);

// Brings resumes saved by earlier versions up to the current shape.
function upgrade(data) {
  if (!data?.header) return data;
  const { links, ...header } = data.header;
  if (!header.profiles && typeof links === "string") header.profiles = lines(links).map(profileFor);
  const order = (data.sectionOrder || []).filter((id) => SECTIONS.includes(id));
  return { ...data, header, sectionOrder: [...new Set([...order, ...SECTIONS])] };
}

const shape = z.object({
  header: z.object({
    name: str(),
    headline: str(),
    email: str(),
    phone: str(),
    location: str(),
    profiles: list({ text: str(), url: link() }, 40),
  }),
  skills: list({ label: str(), items: str(LIMITS.text) }, 20),
  experience: list({ company: str(), url: link(), position: str(), tech: str(LIMITS.text), location: str(), start: str(), end: str(), bullets: str(LIMITS.block) }, 30),
  projects: list({ name: str(), url: link(), code: link(), tech: str(LIMITS.text), bullets: str(LIMITS.block), keep: z.boolean().default(false) }, 30),
  education: list({ institution: str(), degree: str(), specialization: str(), score: str(), start: str(), end: str() }, 15),
  achievements: str(LIMITS.block),
  sectionOrder: z.array(z.enum(SECTIONS)).default(SECTIONS),
  // Job requirements the AI could not back up. Shown in the editor, never printed.
  gaps: str(LIMITS.text),
});

export const resumeDataSchema = z.preprocess(upgrade, shape);

export const resumeName = z.string().trim().min(1, "Name is required").max(80);

export const lines = (s = "") => s.split("\n").map((l) => l.trim()).filter(Boolean);
export const commas = (s = "") => s.split(",").map((v) => v.trim()).filter(Boolean);
