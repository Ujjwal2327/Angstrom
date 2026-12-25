// app/users/[username]/opengraph-image.js
//
// Social preview card for every profile (WhatsApp, LinkedIn, X, Slack,
// Telegram, ...). Next.js wires this file into <meta property="og:image">.
//
// What this version changes
//   1. Fonts load over the network on first use (Inter + JetBrains Mono from
//      jsDelivr's @fontsource mirror), so no /assets folder or .ttf files are
//      needed. They are cached in memory per server instance. A failed
//      download is NOT cached, so the next request tries again; if fonts are
//      unavailable the card still renders with Satori's built-in font.
//   2. The layout now mirrors the profile page's hero: @handle, first name in
//      white, last name in cyan, bio under it.
//   3. One bold element: the initial as a huge ghost letter bleeding off the
//      right edge (same trick as ProfileHero), plus a wavelength line along
//      the bottom, the app's "Å" motif.
//   4. Still text only: no profile picture fetch, never the email.
//
// Latin subsets are used for the fonts, so names with non-Latin letters
// (e.g. Devanagari) fall back to Satori's default glyphs for those letters.

import { ImageResponse } from "next/og";
import { getUserByUsername } from "@/action/user";

export const alt = "Developer portfolio on Angstrom";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// Profiles change; refresh the card at most once an hour.
export const revalidate = 3600;

const BG = "#f8f2e6";
const FG = "#24211e";
const MUTED = "#64513a";
const ACCENT = "#8a5f1c";
const LINE = "#dccca6";

const PAD_X = 72;
const PAD_Y = 56;
const CONTENT_WIDTH = size.width - PAD_X * 2;

// ── Fonts ───────────────────────────────────────────────────────────────────
// Satori reads TTF, OTF and WOFF (not WOFF2), which is what @fontsource ships
// as .woff.
const FONT_CDN = "https://cdn.jsdelivr.net/npm/@fontsource";
const FONT_FILES = [
  { name: "Jost", weight: 400, path: "jost@5/files/jost-latin-400-normal.woff" },
  { name: "Philosopher", weight: 700, path: "philosopher@5/files/philosopher-latin-700-normal.woff" },
];

let fontsPromise;
function loadFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all(
      FONT_FILES.map(async ({ name, weight, path }) => {
        const res = await fetch(`${FONT_CDN}/${path}`, {
          signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
        return { name, weight, style: "normal", data: await res.arrayBuffer() };
      }),
    ).catch((error) => {
      console.error(
        "[og] font download failed, using fallback:",
        error.message,
      );
      fontsPromise = undefined; // let the next request retry
      return undefined;
    });
  }
  return fontsPromise;
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function siteHost() {
  try {
    return new URL(
      process.env.NEXT_PUBLIC_BASE_URL || "https://angstrom.vercel.app",
    ).host;
  } catch {
    return "angstrom.vercel.app";
  }
}

function clamp(text, max) {
  const t = (text || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : cut.length).trimEnd()}…`;
}

// Adds skills left to right until the row is full, always leaving room for a
// "+N" chip when some are left out. 14px per character is a slightly generous
// estimate for JetBrains Mono at 22px.
const CHIP_PAD = 40; // horizontal padding + border
const CHIP_GAP = 12;
const MORE_CHIP_WIDTH = 84;
function fitSkills(skills, budget = CONTENT_WIDTH) {
  const widthOf = (s) => s.length * 14 + CHIP_PAD + CHIP_GAP;
  const fitted = [];
  let used = 0;
  for (const skill of skills) {
    const w = widthOf(skill);
    if (used + w > budget) break;
    fitted.push(skill);
    used += w;
  }
  if (fitted.length < skills.length) {
    while (fitted.length && used + MORE_CHIP_WIDTH > budget) {
      used -= widthOf(fitted.pop());
    }
  }
  return { fitted, hidden: skills.length - fitted.length };
}

const frame = {
  position: "relative",
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: `${PAD_Y}px ${PAD_X}px`,
  overflow: "hidden",
  backgroundColor: BG,
  backgroundImage: "radial-gradient(circle at 100% 0%, rgba(184,138,62,0.28) 0%, rgba(184,138,62,0) 55%)",
  color: FG,
  fontFamily: "Jost",
};

function BrandMark() {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 44,
          height: 44,
          backgroundColor: "#1f1c19",
          borderRadius: 10,
          color: "#f1ebdd",
          fontSize: 28,
          fontWeight: 700,
        }}
      >
        Å
      </div>
      <div
        style={{
          display: "flex",
          marginLeft: 14,
          fontSize: 30,
          fontFamily: "Philosopher",
          fontWeight: 700,
          letterSpacing: -0.5,
        }}
      >
        Angstrom
      </div>
    </div>
  );
}

function GenericCard() {
  return (
    <div style={{ ...frame, justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          fontSize: 168,
          fontWeight: 700,
          color: ACCENT,
          letterSpacing: -6,
        }}
      >
        Angstrom
      </div>
      <div
        style={{ display: "flex", marginTop: 8, fontSize: 38, color: MUTED }}
      >
        Developer toolbox and portfolio builder
      </div>
    </div>
  );
}

export default async function Image({ params }) {
  const fonts = await loadFonts();
  const options = { ...size, ...(fonts ? { fonts } : {}) };

  let username = "";
  try {
    username = decodeURIComponent((await params).username);
  } catch {
    return new ImageResponse(<GenericCard />, options);
  }

  let user = null;
  try {
    user = await getUserByUsername(username);
  } catch {
    user = null;
  }
  if (!user) return new ImageResponse(<GenericCard />, options);

  const first = user.firstname || user.username;
  const last = user.lastname || "";
  const longest = Math.max(first.length, last.length);
  const nameSize =
    longest <= 8 ? 124 : longest <= 11 ? 108 : longest <= 14 ? 90 : 72;
  const about = clamp(user.about, 110);
  const { fitted: skills, hidden } = fitSkills(user.skills || []);
  const initial = (first[0] || "A").toUpperCase();

  const chip = {
    display: "flex",
    alignItems: "center",
    height: 46,
    padding: "0 18px",
    marginRight: CHIP_GAP,
    border: `1px solid ${LINE}`,
    backgroundColor: "rgba(255,252,245,0.8)",
    color: MUTED,
    fontFamily: "Jost",
    fontWeight: 400,
    fontSize: 22,
    whiteSpace: "nowrap",
  };

  return new ImageResponse(
    <div style={frame}>
      {/* Ghost initial, painted first so everything else sits on top */}
      <div
        style={{
          position: "absolute",
          right: -36,
          bottom: -170,
          display: "flex",
          fontSize: 760,
          fontFamily: "Philosopher",
          fontWeight: 700,
          lineHeight: 1,
          color: "rgba(184,138,62,0.07)",
        }}
      >
        {initial}
      </div>

      {/* Top row: brand left, profile URL right (never wraps) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <BrandMark />
        <div
          style={{
            display: "flex",
            padding: "8px 18px",
            border: `1px solid ${LINE}`,
            borderRadius: 999,
            backgroundColor: "rgba(255,252,245,0.8)",
            color: MUTED,
            fontFamily: "Jost",
            fontWeight: 400,
            fontSize: 22,
            whiteSpace: "nowrap",
          }}
        >
          {`${siteHost()}/users/${user.username}`}
        </div>
      </div>

      {/* Middle: handle, name, bio */}
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 900 }}>
        <div
          style={{
            display: "flex",
            marginBottom: 18,
            color: ACCENT,
            fontFamily: "Jost",
            fontWeight: 400,
            fontSize: 30,
          }}
        >
          {`@${user.username}`}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: nameSize,
            fontFamily: "Philosopher",
            fontWeight: 700,
            lineHeight: 0.98,
            letterSpacing: -1,
          }}
        >
          <div style={{ display: "flex", color: FG }}>{first}</div>
          {last ? (
            <div style={{ display: "flex", color: ACCENT }}>{last}</div>
          ) : null}
        </div>
        {about ? (
          <div
            style={{
              display: "flex",
              marginTop: 26,
              fontSize: 31,
              lineHeight: 1.38,
              color: MUTED,
              maxWidth: 820,
            }}
          >
            {about}
          </div>
        ) : null}
      </div>

      {/* Bottom: skills on one line, then the wavelength line */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", flexWrap: "nowrap", height: 46 }}>
          {skills.map((skill) => (
            <div key={skill} style={chip}>
              {skill}
            </div>
          ))}
          {hidden > 0 ? (
            <div
              style={{
                ...chip,
                color: ACCENT,
                borderColor: "rgba(184,138,62,0.4)",
              }}
            >
              {`+${hidden}`}
            </div>
          ) : null}
        </div>
      </div>

      <div style={{ display: "flex", position: "absolute", left: 0, bottom: 0, width: size.width, height: 10, backgroundColor: "#b88a3e" }} />
    </div>,
    options,
  );
}
