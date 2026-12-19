// lib/projectScreenshots.js
//
// Server-only. Takes a screenshot of a project's live site ONCE, stores it in
// Postgres (ProjectScreenshot table) and hands it back later without opening a
// browser again.
//
// Who takes the pictures: only /api/project-preview, which is the one function
// that ships the browser (see next.config.js). Everything else asks it to.
//
//   - When the owner saves: warmProjectScreenshots() runs after the response
//     has gone out (see app/api/user/route.js) and asks /api/project-preview
//     for every live project that has no screenshot of its current URL, or
//     whose screenshot is over 30 days old. Each request is its own function
//     run, so several sites are captured in parallel and a visitor never waits.
//   - As a fallback, the first visitor to ask for a screenshot that does not
//     exist yet triggers the same capture.
//
// Failures are remembered for an hour (in Redis, plus memory), for two reasons:
// a site that blocks bots must not run a whole browser on every page view, and
// the owner can read WHY it failed in /api/user/previews. Saving the profile
// clears the memory, so fixing the site and saving tries again at once.
import prisma from "@/lib/db";
import { handleRedisOperation } from "@/lib/redis";
import { previewVersion } from "@/lib/projectPreview";

const REFRESH_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const WARM_CONCURRENCY = 3;
const WARM_REQUEST_TIMEOUT_MS = 58000;
const FAILURE_TTL_SEC = 60 * 60;

const clip = (text, max = 300) =>
  String(text).length > max ? `${String(text).slice(0, max)}…` : String(text);

export const hasLiveSite = (project) =>
  Boolean(
    project?.id && project.live_url && project.live_url !== project.code_url,
  );

// ── Reading ─────────────────────────────────────────────────────────────────
// The stored image, but only if it is a screenshot of the project's CURRENT
// live URL. Returns { image, createdAt } or null.
export async function getStoredScreenshot(projectId, liveUrl) {
  const row = await prisma.projectScreenshot.findUnique({
    where: { projectId },
    select: { sourceUrl: true, image: true, createdAt: true },
  });
  if (!row || row.sourceUrl !== liveUrl) return null;
  return { image: row.image, createdAt: row.createdAt };
}

// Same, without loading the image: used to decide whether a capture is needed.
async function getStoredInfo(projectId) {
  return prisma.projectScreenshot.findUnique({
    where: { projectId },
    select: { sourceUrl: true, createdAt: true },
  });
}

// ── Remembering failures ────────────────────────────────────────────────────
const failures = new Map(); // key -> { message, at }
const failureKey = (project) =>
  `screenshot-fail:${project.id}:${previewVersion(project.live_url)}`;

export async function getRecentFailure(project) {
  const key = failureKey(project);
  const local = failures.get(key);
  if (local && Date.now() - local.at < FAILURE_TTL_SEC * 1000) return local;
  failures.delete(key);

  const raw = await handleRedisOperation("get", key);
  if (!raw) return null;
  try {
    const record = JSON.parse(raw);
    if (record && typeof record.message === "string") {
      failures.set(key, record);
      return record;
    }
  } catch {
    // Corrupt entry: ignore it.
  }
  return null;
}

async function recordFailure(project, error) {
  const key = failureKey(project);
  const record = { message: clip(error.message), at: Date.now() };
  if (failures.size > 500) failures.delete(failures.keys().next().value);
  failures.set(key, record);
  await handleRedisOperation(
    "set",
    key,
    JSON.stringify(record),
    FAILURE_TTL_SEC,
  );
}

export async function clearFailure(project) {
  const key = failureKey(project);
  failures.delete(key);
  await handleRedisOperation("del", key);
}

// ── Capturing (only call this from a function that ships the browser) ───────
const inflight = new Map(); // "id:url" -> Promise, so two callers share one capture

/**
 * Captures project.live_url, stores it, and returns the image (a Buffer).
 *
 * Throws if the capture fails (error.code === "BUSY" when this server is
 * already capturing, "RECENT_FAILURE" when it failed within the last hour; pass
 * { ignoreFailure: true } to try anyway). A failure to STORE is only logged: the
 * image was captured, so the caller still gets it. An existing screenshot is
 * only ever replaced by a successful new one.
 */
export function captureAndStore(project, { ignoreFailure = false } = {}) {
  const key = `${project.id}:${project.live_url}`;
  let work = inflight.get(key);
  if (!work) {
    work = (async () => {
      if (!ignoreFailure) {
        const failure = await getRecentFailure(project);
        if (failure) {
          const error = new Error(failure.message);
          error.code = "RECENT_FAILURE";
          throw error;
        }
      }

      let image;
      try {
        // Loaded here, not at the top, so nothing that merely imports this
        // module has to load the browser library.
        const { captureScreenshot } = await import("@/lib/captureScreenshot");
        image = await captureScreenshot(project.live_url);
      } catch (error) {
        // "Busy" says nothing about the site, so it is not remembered.
        if (error.code !== "BUSY") await recordFailure(project, error);
        throw error;
      }

      await clearFailure(project);
      try {
        await prisma.projectScreenshot.upsert({
          where: { projectId: project.id },
          create: { projectId: project.id, sourceUrl: project.live_url, image },
          update: { sourceUrl: project.live_url, image, createdAt: new Date() },
        });
      } catch (error) {
        // Most likely the project was deleted while the browser was running.
        console.warn(
          `[projectScreenshots] could not store #${project.id}: ${error.message}`,
        );
      }
      return image;
    })().finally(() => inflight.delete(key));
    inflight.set(key, work);
  }
  return work;
}

// ── After the owner saves ───────────────────────────────────────────────────
async function mapWithLimit(items, limit, task) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await task(items[next++]);
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
}

/**
 * Called after the owner saves. For every live project whose screenshot is
 * missing, of an old URL, or over 30 days old, asks /api/project-preview to take
 * it (each ask runs in its own function, so they happen in parallel). Never
 * throws: it runs in the background and nobody is waiting.
 *
 * `origin` is where this app is served from, e.g. https://angstrom.vercel.app.
 */
export async function warmProjectScreenshots(projects, { origin }) {
  const summary = { asked: [], upToDate: [], failed: [] };
  const todo = [];

  for (const project of projects ?? []) {
    if (!hasLiveSite(project)) continue;
    try {
      const stored = await getStoredInfo(project.id);
      const sameUrl = stored?.sourceUrl === project.live_url;
      const stale =
        sameUrl && Date.now() - stored.createdAt.getTime() > REFRESH_AFTER_MS;
      if (sameUrl && !stale) {
        summary.upToDate.push(project.id);
        continue;
      }
      // Old enough to retake: remove it so the route takes a new one instead of
      // serving the stored copy.
      if (stale)
        await prisma.projectScreenshot.delete({
          where: { projectId: project.id },
        });
      // A save is a fresh start: the owner may just have fixed their site.
      await clearFailure(project);
      todo.push(project);
    } catch (error) {
      summary.failed.push(`#${project.id} (${error.message})`);
    }
  }

  await mapWithLimit(todo, WARM_CONCURRENCY, async (project) => {
    const url = `${origin}/api/project-preview?id=${project.id}&v=${previewVersion(project.live_url)}`;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(WARM_REQUEST_TIMEOUT_MS),
      });
      await response.arrayBuffer().catch(() => {});
      if (response.ok) summary.asked.push(project.id);
      else summary.failed.push(`#${project.id} (HTTP ${response.status})`);
    } catch (error) {
      summary.failed.push(`#${project.id} (${error.message})`);
    }
  });

  console.info(
    `[projectScreenshots] after save: captured ${summary.asked.length}, up to date ${summary.upToDate.length}, failed ${summary.failed.length}${summary.failed.length ? `: ${summary.failed.join("; ")}` : ""}`,
  );
  return summary;
}

// ── For /api/user/previews ──────────────────────────────────────────────────
// What is stored for a project, and why the last capture failed if it did.
export async function describeStoredScreenshot(project) {
  if (!hasLiveSite(project)) return null;
  const row = await prisma.projectScreenshot.findUnique({
    where: { projectId: project.id },
    select: { sourceUrl: true, createdAt: true, image: true },
  });
  const failure = await getRecentFailure(project);
  const lastCaptureFailure = failure
    ? {
        message: failure.message,
        minutesAgo: Math.round((Date.now() - failure.at) / 60000),
      }
    : undefined;

  if (!row) return { stored: false, lastCaptureFailure };
  return {
    stored: true,
    forCurrentUrl: row.sourceUrl === project.live_url,
    ageMinutes: Math.round((Date.now() - row.createdAt.getTime()) / 60000),
    sizeKB: Math.round(row.image.byteLength / 1024),
    lastCaptureFailure,
  };
}
