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

const BG = "#070d10";
const FG = "#f2f7f8";
const MUTED = "#9fb0b7";
const ACCENT = "#22d3ee";
const LINE = "#24383f";

const PAD_X = 72;
const PAD_Y = 56;
const CONTENT_WIDTH = size.width - PAD_X * 2;

// ── Fonts ───────────────────────────────────────────────────────────────────
// Satori reads TTF, OTF and WOFF (not WOFF2), which is what @fontsource ships
// as .woff.
const FONT_CDN = "https://cdn.jsdelivr.net/npm/@fontsource";
const FONT_FILES = [
  {
    name: "Inter",
    weight: 400,
    path: "inter@5/files/inter-latin-400-normal.woff",
  },
  {
    name: "Inter",
    weight: 800,
    path: "inter@5/files/inter-latin-800-normal.woff",
  },
  {
    name: "JetBrains Mono",
    weight: 500,
    path: "jetbrains-mono@5/files/jetbrains-mono-latin-500-normal.woff",
  },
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

// A sine wave across the full width: the "Å" (wavelength) motif.
function wavePath(width, height, cycles, amplitude) {
  const mid = height / 2;
  const points = [];
  for (let x = 0; x <= width; x += 6) {
    const y = mid + amplitude * Math.sin((x / width) * Math.PI * 2 * cycles);
    points.push(`${x === 0 ? "M" : "L"}${x} ${y.toFixed(2)}`);
  }
  return points.join(" ");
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
  backgroundImage: [
    "radial-gradient(circle at 100% 0%, rgba(34,211,238,0.26) 0%, rgba(34,211,238,0) 52%)",
    "radial-gradient(circle at 0% 100%, rgba(99,102,241,0.16) 0%, rgba(99,102,241,0) 48%)",
    "linear-gradient(rgba(255,255,255,0.035) 1px, rgba(255,255,255,0) 1px)",
    "linear-gradient(90deg, rgba(255,255,255,0.035) 1px, rgba(255,255,255,0) 1px)",
  ].join(", "),
  backgroundSize: "100% 100%, 100% 100%, 48px 48px, 48px 48px",
  color: FG,
  fontFamily: "Inter",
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
          border: `2px solid ${ACCENT}`,
          color: ACCENT,
          fontSize: 28,
          fontWeight: 800,
        }}
      >
        Å
      </div>
      <div
        style={{
          display: "flex",
          marginLeft: 14,
          fontSize: 30,
          fontWeight: 800,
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
          fontWeight: 800,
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
    backgroundColor: "rgba(255,255,255,0.03)",
    color: MUTED,
    fontFamily: "JetBrains Mono",
    fontWeight: 500,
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
          fontWeight: 800,
          lineHeight: 1,
          color: "rgba(34,211,238,0.07)",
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
            backgroundColor: "rgba(7,13,16,0.6)",
            color: MUTED,
            fontFamily: "JetBrains Mono",
            fontWeight: 500,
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
            fontFamily: "JetBrains Mono",
            fontWeight: 500,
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
            fontWeight: 800,
            lineHeight: 0.98,
            letterSpacing: -4,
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
                borderColor: "rgba(34,211,238,0.4)",
              }}
            >
              {`+${hidden}`}
            </div>
          ) : null}
        </div>
      </div>

      {/* Wavelength line, full bleed along the very bottom */}
      <svg
        width={size.width}
        height={28}
        viewBox={`0 0 ${size.width} 28`}
        style={{ position: "absolute", left: 0, bottom: 0 }}
      >
        <path
          d={wavePath(size.width, 28, 10, 7)}
          fill="none"
          stroke="rgba(34,211,238,0.55)"
          strokeWidth={2}
        />
      </svg>
    </div>,
    options,
  );
}
