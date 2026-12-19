// lib/projectScreenshots.js
//
// Server-only. Takes a screenshot of a project's live site ONCE, stores it in
// Postgres (ProjectScreenshot table) and hands it back later without opening a
// browser again.
//
// When captures happen:
//   - When the owner saves their profile: warmProjectScreenshots() runs after
//     the response has gone out (see app/api/user/route.js) and captures every
//     live project that has no screenshot yet, whose live URL changed, or whose
//     screenshot is more than 30 days old. A visitor never has to wait.
//   - As a fallback, the first time a visitor asks for a screenshot that does
//     not exist yet (profiles saved before this feature, or projects the save
//     did not have time for): /api/project-preview calls captureAndStore().
//
// Both paths end up in the same table, so a site is captured once, not once per
// visitor or per region.
import prisma from "@/lib/db";

const REFRESH_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
// A save only gets ~60 s to run. Do not START another capture after this long;
// anything left over is picked up by the visitor fallback instead.
const WARM_START_BUDGET_MS = 25000;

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

// ── Capturing ───────────────────────────────────────────────────────────────
const inflight = new Map(); // "id:url" -> Promise, so two callers share one capture

/**
 * Captures project.live_url, stores it, and returns the image (a Buffer).
 * Throws if the capture fails. A failure to STORE is only logged: the image was
 * captured, so the caller still gets it.
 */
export function captureAndStore(project) {
  const key = `${project.id}:${project.live_url}`;
  let work = inflight.get(key);
  if (!work) {
    work = (async () => {
      // Loaded here, not at the top: this module is also imported by the save
      // route, which GET /api/user shares, and that should not have to load the
      // browser library on every cold start just to answer a profile lookup.
      const { captureScreenshot } = await import("@/lib/captureScreenshot");
      const image = await captureScreenshot(project.live_url);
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

async function needsCapture(project) {
  const stored = await getStoredInfo(project.id);
  if (!stored) return true;
  if (stored.sourceUrl !== project.live_url) return true;
  return Date.now() - stored.createdAt.getTime() > REFRESH_AFTER_MS;
}

/**
 * Called after the owner saves. Captures what is missing or stale, one site at
 * a time, and never throws (it runs in the background, nobody is waiting).
 * Returns a short summary, which is only used by tests and logs.
 */
export async function warmProjectScreenshots(
  projects,
  { startBudgetMs = WARM_START_BUDGET_MS } = {},
) {
  const started = Date.now();
  const summary = { captured: [], skipped: [], failed: [], deferred: [] };

  for (const project of projects ?? []) {
    if (!hasLiveSite(project)) continue;
    try {
      if (!(await needsCapture(project))) {
        summary.skipped.push(project.id);
        continue;
      }
      if (Date.now() - started > startBudgetMs) {
        summary.deferred.push(project.id);
        continue;
      }
      await captureAndStore(project);
      summary.captured.push(project.id);
    } catch (error) {
      summary.failed.push(project.id);
      console.warn(
        `[projectScreenshots] #${project.id} ${project.live_url}: ${error.message}`,
      );
    }
  }

  console.info(
    `[projectScreenshots] after save: captured ${summary.captured.length}, up to date ${summary.skipped.length}, failed ${summary.failed.length}, left for first view ${summary.deferred.length}`,
  );
  return summary;
}

// For /api/user/previews: what is stored for a project, without the image.
export async function describeStoredScreenshot(project) {
  if (!hasLiveSite(project)) return null;
  const row = await prisma.projectScreenshot.findUnique({
    where: { projectId: project.id },
    select: { sourceUrl: true, createdAt: true, image: true },
  });
  if (!row) return "none yet";
  return {
    forCurrentUrl: row.sourceUrl === project.live_url,
    ageMinutes: Math.round((Date.now() - row.createdAt.getTime()) / 60000),
    sizeKB: Math.round(row.image.byteLength / 1024),
  };
}
