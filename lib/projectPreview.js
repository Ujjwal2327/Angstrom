// lib/projectPreview.js

/**
 * Decide what preview image a project card should show, and return everything
 * needed to render it.
 *
 * - If `live_url` exists and differs from `code_url`, treat the project as having
 *   a real live deployment: use Microlink's free screenshot embed (no API key,
 *   works as a plain <img src>) to show an actual current screenshot, and flag
 *   `isLive` so the card can show a "live" badge.
 * - Otherwise, fall back to GitHub's own native repo OpenGraph card image
 *   (the same image GitHub generates when a repo link is shared on social media).
 *   This only works if `code_url` is a github.com/{owner}/{repo} URL; if it isn't,
 *   `previewUrl` comes back null and the card should show a quiet placeholder.
 *
 * Note: Microlink's free tier is rate-limited (25 requests/day at time of writing,
 * 2 concurrent requests, 30s timeout). Responses are cached for 24 hours and cache
 * hits don't count against the quota. If Angstrom sees real volume, consider
 * resolving the screenshot URL server-side and caching it instead of hitting
 * Microlink from every visitor's browser.
 */
export function getProjectPreview(project) {
  const hasLiveUrl = project.live_url && project.live_url !== project.code_url;

  if (hasLiveUrl) {
    // waitUntil / waitForTimeout give JS-heavy and animated sites time to
    // render before the capture, so dark apps don't come back as an empty
    // screenshot. Changing these params also bypasses any blank capture that
    // Microlink has already cached (responses are cached for 24 hours).
    const params = new URLSearchParams({
      url: project.live_url,
      screenshot: "true",
      meta: "false",
      embed: "screenshot.url",
      waitUntil: "networkidle2",
      waitForTimeout: "4000",
    });
    return {
      previewUrl: `https://api.microlink.io/?${params.toString()}`,
      isLive: true,
    };
  }

  const githubMatch = project.code_url?.match(
    /github\.com\/([^/]+)\/([^/?#]+)/i,
  );

  if (githubMatch) {
    const [, owner, repo] = githubMatch;
    return {
      previewUrl: `https://opengraph.githubassets.com/1/${owner}/${repo.replace(
        /\.git$/,
        "",
      )}`,
      isLive: false,
    };
  }

  return { previewUrl: null, isLive: false };
}
