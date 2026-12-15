// app/users/[username]/opengraph-image.js
//
// Social preview card for every profile (shown when a profile link is shared
// on LinkedIn, X, Slack, WhatsApp, Telegram, ...). Next.js wires this file into
// the page's <meta property="og:image"> automatically.
//
// Deliberately uses only text from the profile: name, handle, a short bio and
// the first few skills. It does not fetch the profile picture (a user-supplied
// URL the server would have to download) and never includes the email.
//
// WHAT CHANGED vs the previous version
//   1. Real fonts. Without a font passed to ImageResponse, Satori falls back
//      to one regular-weight font and silently ignores fontWeight: 700, which
//      is why the name looked thin. Put Inter-Regular.ttf and Inter-Bold.ttf
//      in /assets (see README note below). If they are missing the card still
//      renders, just with the fallback font.
//   2. The URL moved to the top row and never wraps. Before, it shared the
//      bottom row with the skills, got squeezed, and broke onto two lines.
//   3. The bottom row holds only skills, on one line, and only as many as fit.
//   4. Larger name and bio, and the bio is shorter so it ends cleanly.
//
// FONT FILES: download Inter from https://fonts.google.com/specimen/Inter
// (or https://rsms.me/inter/) and copy these two files to /assets:
//   assets/Inter-Regular.ttf
//   assets/Inter-Bold.ttf
// Satori reads TTF, OTF and WOFF. It cannot read WOFF2.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getUserByUsername } from "@/action/user";

export const alt = "Developer portfolio on Angstrom";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#0a1114";
const SURFACE = "#0f1a1e";
const FG = "#f2f7f8";
const MUTED = "#a3b2b8";
const ACCENT = "#06d8f9";
const LINE = "#2b4048";

const PAD_X = 72;
const CONTENT_WIDTH = size.width - PAD_X * 2;

// Read once per server instance, not once per image.
let fontsPromise;
function loadFonts() {
  fontsPromise ??= Promise.all([
    readFile(join(process.cwd(), "assets/Inter-Regular.ttf")),
    readFile(join(process.cwd(), "assets/Inter-Bold.ttf")),
  ])
    .then(([regular, bold]) => [
      { name: "Inter", data: regular, weight: 400, style: "normal" },
      { name: "Inter", data: bold, weight: 700, style: "normal" },
    ])
    .catch((error) => {
      console.error("[og] fonts not found, using fallback:", error.message);
      return undefined;
    });
  return fontsPromise;
}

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

// Adds skills left to right until the estimated width runs out, so the row
// never wraps and never runs under another element. 14px per character is a
// slightly generous estimate for Inter at 24px.
function fitSkills(skills, budget = CONTENT_WIDTH) {
  const fitted = [];
  let used = 0;
  for (const skill of skills) {
    const chipWidth = skill.length * 14 + 36 + 12; // text + padding + gap
    if (used + chipWidth > budget) break;
    fitted.push(skill);
    used += chipWidth;
  }
  return fitted;
}

const frame = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: `56px ${PAD_X}px`,
  backgroundColor: BG,
  backgroundImage:
    "radial-gradient(circle at 92% 0%, rgba(6,216,249,0.22) 0%, rgba(10,17,20,0) 55%)",
  color: FG,
  fontFamily: "Inter",
};

function GenericCard() {
  return (
    <div style={{ ...frame, justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          fontSize: 160,
          fontWeight: 700,
          color: ACCENT,
          letterSpacing: -5,
        }}
      >
        Angstrom
      </div>
      <div
        style={{ display: "flex", marginTop: 12, fontSize: 38, color: MUTED }}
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
  const nameSize = longest <= 8 ? 136 : longest <= 11 ? 112 : 88;
  const about = clamp(user.about, 120);
  const skills = fitSkills((user.skills || []).slice(0, 8));
  const initial = (first[0] || "A").toUpperCase();

  return new ImageResponse(
    <div style={frame}>
      {/* Top row: brand left, profile URL right (never wraps) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            color: ACCENT,
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: -0.5,
          }}
        >
          Angstrom
        </div>
        <div
          style={{
            display: "flex",
            color: MUTED,
            fontSize: 26,
            whiteSpace: "nowrap",
          }}
        >
          {`${siteHost()}/users/${user.username}`}
        </div>
      </div>

      {/* Middle: name block + initial */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 48,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: 780,
          }}
        >
          <div
            style={{
              display: "flex",
              color: ACCENT,
              fontSize: 30,
              marginBottom: 14,
            }}
          >
            {`@${user.username}`}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              lineHeight: 1,
              fontWeight: 700,
              fontSize: nameSize,
              letterSpacing: -3,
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
                marginTop: 28,
                fontSize: 32,
                lineHeight: 1.35,
                color: MUTED,
              }}
            >
              {about}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 240,
            height: 240,
            flexShrink: 0,
            border: `2px solid ${ACCENT}`,
            backgroundColor: SURFACE,
            color: ACCENT,
            fontSize: 160,
            fontWeight: 700,
          }}
        >
          {initial}
        </div>
      </div>

      {/* Bottom row: skills only, one line */}
      <div
        style={{
          display: "flex",
          flexWrap: "nowrap",
          overflow: "hidden",
          height: 48,
        }}
      >
        {skills.map((skill) => (
          <div
            key={skill}
            style={{
              display: "flex",
              alignItems: "center",
              padding: "0 18px",
              marginRight: 12,
              height: 48,
              border: `1px solid ${LINE}`,
              color: MUTED,
              fontSize: 24,
              whiteSpace: "nowrap",
            }}
          >
            {skill}
          </div>
        ))}
      </div>
    </div>,
    options,
  );
}
