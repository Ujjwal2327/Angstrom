import { z } from "zod";

// Web links only: z.url() on its own also accepts javascript: and data:.
const isUrl = (value) => /^https?:\/\//i.test(value || "") && z.string().url().max(500).safeParse(value).success;

export const projectSchema = z
  .object({
    order: z.number(),
    name: z.string().trim().min(1, { message: "Project name is required" }).max(100),
    // Empty when the code is private.
    code_url: z.string().trim().refine((v) => !v || isUrl(v), { message: "Invalid URL" }),
    image: z.string().regex(/^(\/api\/image\/[a-z0-9]+)?$/i).optional(),
    live_url: z.string().trim().refine((v) => !v || isUrl(v), { message: "Enter a full link, starting with https://" }).optional(),
    // Optional grouping label (e.g. "Client Work", "Independent") — see
    // components/profile/ProjectsGrid.js for how/when this turns into a
    // filter on the public profile.
    category: z
      .string()
      .trim()
      .max(30, "Category cannot exceed 30 characters")
      .optional(),
    skills: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Skill must be at least 1 character")
          .max(30, "Skill cannot exceed 30 characters"),
      )
      .min(1, { message: "At least one skill is required for the project" })
      .max(50),
    about: z
      .string()
      .trim()
      .min(1, { message: "Project description is required" })
      .max(3000),
  })
  .refine((data) => data.code_url || isUrl(data.live_url), {
    path: ["code_url"],
    message: "Add a live link or a code link",
  })
  .transform((data) => {
    const filteredSkills = (data.skills || []).filter(
      (skill) => skill.trim() !== "",
    );
    return {
      ...data,
      live_url: data.live_url || data.code_url,
      category: data.category || "",
      skills: filteredSkills,
    };
  });
