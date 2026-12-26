import { readJson } from "@/lib/readJson";

export async function resumeRequest(path, method = "GET", body) {
  const response = await fetch(`/api/resumes${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await readJson(response);
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

// The first resume's id ends in the user id; its address is just /resume/default.
export const resumeHref = (id) => `/resume/${id.startsWith("default-") ? "default" : id}`;
