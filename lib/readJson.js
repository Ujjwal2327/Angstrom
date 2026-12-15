// lib/readJson.js
// Vercel answers a timed-out or crashed function with plain text, not JSON.
export async function readJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      response.status === 504
        ? "The server took too long. Reload your profile to check whether the change was saved."
        : `The server returned an unexpected response (${response.status}). Please try again.`,
    );
  }
}
