import { z } from "zod";

export const experienceSchema = z
  .object({
    order: z.number(),
    company: z.string().trim().min(1, { message: "Company name is required" }),
    company_url: z
      .string()
      .trim()
      .refine((v) => !v || (/^https?:\/\//i.test(v) && z.string().url().safeParse(v).success), {
        message: "Enter a full link, starting with https://",
      })
      .optional(),
    position: z.string().trim().min(1, { message: "Position is required" }),
    start: z.string().trim().min(1, { message: "Start date is required" }),
    end: z.string().trim().optional(),
    about: z.string().trim().optional(),
  })
  .transform((data) => ({
    ...data,
    end: data.end || "Present",
  }));
