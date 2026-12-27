import { z } from "zod";

export const educationSchema = z
  .object({
    order: z.number(),
    institution: z
      .string()
      .trim()
      .min(1, { message: "Institution name is required" }).max(200),
    degree: z.string().trim().min(1, { message: "Degree is required" }).max(200),
    specialization: z.string().trim().max(200).optional(),
    score: z.string().trim().max(50).optional(),
    start: z.string().trim().min(1, { message: "Start date is required" }).max(50),
    end: z.string().trim().max(50).optional(),
  })
  .transform((data) => ({
    ...data,
    end: data.end || "Present",
  }));
