import { z } from "zod";

export const experienceSchema = z
  .object({
    order: z.number(),
    company: z.string().trim().min(1, { message: "Company name is required" }).max(200),
    company_url: z
      .string()
      .trim()
      .max(500)
      .refine((v) => !v || (/^https?:\/\//i.test(v) && z.string().url().safeParse(v).success), {
        message: "Enter a full link, starting with https://",
      })
      .optional(),
    position: z.string().trim().min(1, { message: "Position is required" }).max(200),
    start: z.string().trim().min(1, { message: "Start date is required" }).max(50),
    end: z.string().trim().max(50).optional(),
    about: z.string().trim().max(3000).optional(),
  })
  .transform((data) => ({
    ...data,
    end: data.end || "Present",
  }));
