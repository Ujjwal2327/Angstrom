import { categorizedSkills, profiles as knownProfiles } from "@/constants";
import { fromAchievements } from "@/components/forms/ProfileForm/shared/getFormDefaultValues";
import { skillLabel } from "@/lib/skillLabel";
import { profileFor, siteOf } from "./sites";
import { resumeDataSchema, LIMITS, SECTIONS } from "./schema";

const cut = (v, max = LIMITS.line) => (v || "").trim().slice(0, max);

// One bullet per line; a single paragraph is split into sentences.
function toBullets(about = "") {
  let parts = about.split("\n");
  if (parts.length === 1) parts = about.split(/(?<=[.!?])\s+(?=[A-Z])/);
  return cut(parts.map((p) => p.replace(/^[\s•*-]+/, "").trim()).filter(Boolean).join("\n"), LIMITS.block);
}

function groupSkills(ids = []) {
  const groups = new Map();
  for (const id of ids) {
    const category = Object.values(categorizedSkills).find((c) => Object.hasOwn(c.skills, id));
    const label = category?.title || "Other";
    groups.set(label, [...(groups.get(label) || []), skillLabel(id)]);
  }
  const first = ["Programming Languages", "Backend Development", "Frontend Development", "Database"];
  const rank = (label) => (first.indexOf(label) + 1 || first.length + 1);
  return [...groups].sort(([a], [b]) => rank(a) - rank(b)).map(([label, items]) => ({ label, items: cut(items.join(", "), LIMITS.text) }));
}

const FIRST = ["linkedin", "github", "leetcode", "codeforces", "codechef"];

// Every profile on the portfolio, plus the portfolio page itself.
function portfolioProfiles(user) {
  const base = (process.env.NEXT_PUBLIC_BASE_URL || "https://angstrom.vercel.app").replace(/\/$/, "");
  const keys = [...new Set([...FIRST, ...Object.keys(user.profiles || {})])].filter(
    (k) => user.profiles?.[k] && knownProfiles[k],
  );
  return [
    profileFor(`${base}/users/${user.username}`),
    ...keys.map((k) => ({ text: knownProfiles[k].name, url: knownProfiles[k].base_url + user.profiles[k] })),
  ];
}

// Resumes saved by earlier versions have one project link and few profiles.
export function upgradeSaved(raw, user) {
  const parsed = resumeDataSchema.safeParse(raw);
  if (!parsed.success) return raw;
  const data = parsed.data;

  if (!raw.header.profiles) {
    const have = new Set(data.header.profiles.map((p) => siteOf(p.url)));
    data.header.profiles.push(...portfolioProfiles(user).filter((p) => !have.has(siteOf(p.url))));
  }
  // Picks up a company link for resumes saved before there was one.
  data.experience = data.experience.map((e, i) => {
    if (raw.experience[i].url !== undefined) return e;
    const saved = user.experience?.find((x) => x.company === e.company && x.position === e.position);
    return { ...e, url: saved?.company_url || "" };
  });
  data.projects = data.projects.map((p, i) => {
    if (raw.projects[i].code !== undefined) return p;
    const code = user.projects?.find((x) => x.name === p.name)?.code_url || "";
    return { ...p, code, url: p.url === code ? "" : p.url };
  });
  return data;
}

// `previous` is an older resume's data: phone and location are not part of the
// portfolio, so they are carried over from there.
export function resumeFromPortfolio(user, previous) {
  const highlights = user.highlights?.length ? user.highlights : fromAchievements(user.achievements);

  return resumeDataSchema.parse({
    header: {
      name: cut([user.firstname, user.lastname].filter(Boolean).join(" ") || user.username),
      headline: cut(user.experience?.[0]?.position),
      email: user.email,
      phone: previous?.header?.phone || "",
      location: previous?.header?.location || "",
      profiles: portfolioProfiles(user),
    },
    skills: groupSkills(user.skills).slice(0, 20),
    experience: (user.experience || []).slice(0, 30).map((e) => ({
      company: cut(e.company),
      url: cut(e.company_url, LIMITS.url),
      position: cut(e.position),
      tech: "",
      location: "",
      start: cut(e.start),
      end: cut(e.end || "Present"),
      bullets: toBullets(e.about),
    })),
    projects: (user.projects || []).slice(0, 30).map((p) => ({
      name: cut(p.name),
      url: cut(p.live_url === p.code_url ? "" : p.live_url, LIMITS.url),
      code: cut(p.code_url, LIMITS.url),
      tech: cut((p.skills || []).map(skillLabel).join(", "), LIMITS.text),
      bullets: toBullets(p.about),
      keep: Boolean(previous?.projects?.some((x) => x.keep && x.name === p.name)),
    })),
    education: (user.education || []).slice(0, 15).map((e) => ({
      institution: cut(e.institution),
      degree: cut(e.degree),
      specialization: cut(e.specialization),
      score: cut(e.score),
      start: cut(e.start),
      end: cut(e.end || "Present"),
    })),
    achievements: cut(
      highlights
        .map((h) => [[h.figure, h.title].filter(Boolean).join(" "), h.description].filter(Boolean).join(": "))
        .join("\n"),
      LIMITS.block,
    ),
    sectionOrder: SECTIONS,
    gaps: "",
  });
}
