// components/forms/ProfileForm/schemas/usernameSchema.js
//
// One definition of "what is a valid username", shared by the register form,
// the edit form (formSchema.js) and the API (route.js reuses
// formSchema.shape.username). The username becomes part of the profile URL
// (/users/<username>), so anything that is not URL-safe, such as "a/b",
// "a?b" or "a#b", would break the page.
import { z } from "zod";

export const USERNAME_PATTERN = /^[a-z0-9_-]+$/i;

export const usernameSchema = z
  .string()
  .trim()
  .min(2, { message: "Username must be at least 2 characters." })
  .max(15, { message: "Username must be at most 15 characters." })
  .regex(USERNAME_PATTERN, {
    message: "Use only letters, numbers, - and _.",
  })
  .transform((username) => username.toLowerCase());
