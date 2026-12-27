import { z } from "zod";
import { usernameSchema } from "./usernameSchema";
import { projectSchema } from "./projectSchema";
import { educationSchema } from "./educationSchema";
import { experienceSchema } from "./experienceSchema";
import { resolveUrl, uniqueValidator } from "@/utils";
import { default_user_pic, defaultSectionOrder, profiles as knownProfiles } from "@/constants";

export const formSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email" }),
  username: usernameSchema,
  about: z.string().trim().max(2000).optional(),
  pic: z
    .string()
    .trim()
    .optional()
    // Only an https address or a path on this site. Anything else gets the default.
    .transform((val) =>
      /^(https:\/\/|\/(?![\/\\]))/i.test(val || "") && val.length <= 500 ? resolveUrl(val, default_user_pic) : default_user_pic,
    ),
  // Public profile shows the email only when this is true (default: hidden).
  showEmail: z.boolean().default(false),
  firstname: z.string().trim().max(100).optional(),
  lastname: z.string().trim().max(100).optional(),
  achievements: z
    .string()
    .trim()
    .max(20000)
    .optional()
    .transform((val) => {
      return val === "<p></p>" || val === "<h2></h2>" ? "" : val;
    }),
  highlights: z
    .array(
      z.object({
        label: z.string().trim().max(60).optional(),
        figure: z.string().trim().max(20).optional(),
        title: z.string().trim().min(1, "Title is required").max(80),
        description: z.string().trim().max(300).optional(),
      }),
    )
    .max(9, "Up to 9 highlights")
    .default([]),
  // Which order the 5 public sections render in — see
  // sections/SectionOrderSection.js. Must be exactly one of each known id;
  // action/user.js re-checks this server-side too, since this schema only
  // guards the real edit form, not a direct /api/user PUT.
  sectionOrder: z
    .array(z.enum(defaultSectionOrder))
    .refine(
      (order) =>
        order.length === defaultSectionOrder.length &&
        new Set(order).size === defaultSectionOrder.length,
      { message: "Section order must include each section exactly once." },
    ),
  profiles: z
    .record(z.string().trim(), z.string().trim().max(200).optional())
    .transform((profiles) => {
      // BUGFIX: ProfilesSection renders a form field for every known
      // platform (~25 of them), but `defaultValues` only seeds the ones the
      // user actually has set. Untouched fields stay `undefined` rather than
      // `""`, so the old filter (`value !== ""`) let dozens of
      // `platform: undefined` entries through on every save. They happened
      // to get silently dropped by JSON serialization on the way into
      // Prisma's Json column, but only by accident — filtering them out
      // explicitly here is the actual fix, not a coincidence we should rely
      // on.
      return Object.fromEntries(
        Object.entries(profiles).filter(
          // Known platforms only, so the column cannot hold made-up keys.
          ([key, value]) => Object.hasOwn(knownProfiles, key) && value !== undefined && value !== "",
        ),
      );
    }),
  skills: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Skill must be at least 1 character")
        .max(30, "Skill cannot exceed 30 characters"),
    )
    .max(200, "Up to 200 skills")
    .default([]),
  experience: z
    .array(experienceSchema)
    .max(30, "Up to 30 experience entries")
    .refine(
      (experience) => {
        const combinations = experience.map(
          (item) => `${item.company}|${item.position}`,
        );
        return uniqueValidator(combinations);
      },
      { message: "Company and Position combinations must be unique." },
    )
    .transform((experience) =>
      experience.map((exp, index) => ({
        ...exp,
        order: index,
      })),
    ),
  projects: z
    .array(projectSchema)
    .max(60, "Up to 60 projects")
    .refine(
      (projects) => {
        const projectNames = projects.map((item) => item.name);
        return uniqueValidator(projectNames);
      },
      { message: "Project names must be unique." },
    )
    .transform((projects) =>
      projects.map((project, index) => ({
        ...project,
        order: index,
      })),
    ),
  education: z
    .array(educationSchema)
    .max(15, "Up to 15 education entries")
    .refine(
      (education) => {
        const degrees = education.map((item) => item.degree);
        return uniqueValidator(degrees);
      },
      { message: "Degrees must be unique." },
    )
    .transform((education) =>
      education.map((edu, index) => ({
        ...edu,
        order: index,
      })),
    ),
});
