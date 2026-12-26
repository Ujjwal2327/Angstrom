// components/forms/ProfileForm/shared/getFormDefaultValues.js
//
// Single source of truth for "user (DB shape) -> form (react-hook-form shape)".
// Previously this mapping lived inline inside ProfileForm.js's useForm() call.
// Pulling it out means the AI-import feature can build its "current profile"
// JSON from the exact same shape the form itself uses — the two can't drift
// apart the way two separate hand-written mappings eventually would.

import {
  profiles as knownProfiles,
  default_user_pic,
  defaultSectionOrder,
} from "@/constants";
import { resolveUrl } from "@/utils";

// Before any highlight is saved, suggest one per heading of the old text.
export function fromAchievements(html = "") {
  const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return [...(html || "").matchAll(/<h2>(.*?)<\/h2>(.*?)(?=<h2>|$)/gs)].slice(0, 9).map((m) => ({
    label: "",
    figure: "",
    title: text(m[1]).slice(0, 80),
    description: text(m[2]).slice(0, 300),
  }));
}

export function getFormDefaultValues(user) {
  return {
    username: user.username,
    email: user.email,
    firstname: user.firstname || "",
    lastname: user.lastname || "",
    pic: resolveUrl(user.pic, default_user_pic),
    about: user.about || "",
    showEmail: Boolean(user.showEmail),
    achievements: user.achievements || "",
    highlights: user.highlights?.length
      ? user.highlights.map((h) => ({
          label: h.label || "",
          figure: h.figure || "",
          title: h.title,
          description: h.description || "",
        }))
      : fromAchievements(user.achievements),
    skills: user.skills || [],
    // Falls back to the default (education last) whenever the saved order
    // doesn't look like a complete permutation of the known sections —
    // covers both a brand-new user and a Redis-cached user object from
    // before this field existed (see action/user.js).
    sectionOrder:
      Array.isArray(user.sectionOrder) &&
      user.sectionOrder.length === defaultSectionOrder.length
        ? user.sectionOrder
        : defaultSectionOrder,
    profiles: Object.keys(knownProfiles).reduce((acc, p) => {
      if (user.profiles?.[p]) acc[p] = user.profiles[p];
      return acc;
    }, {}),
    projects:
      user.projects?.map((p) => ({
        order: p.order,
        name: p.name,
        live_url: p.live_url,
        image: p.image || "",
        code_url: p.code_url,
        category: p.category || "",
        skills: p.skills || [],
        about: p.about,
      })) || [],
    education:
      user.education?.map((e) => ({
        order: e.order,
        institution: e.institution,
        degree: e.degree,
        score: e.score || "",
        specialization: e.specialization || "",
        start: e.start,
        end: e.end,
      })) || [],
    experience:
      user.experience?.map((e) => ({
        order: e.order,
        company: e.company,
        company_url: e.company_url || "",
        position: e.position,
        start: e.start,
        end: e.end || "",
        about: e.about,
      })) || [],
  };
}
