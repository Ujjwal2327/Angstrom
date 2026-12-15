// app/users/[username]/opengraph-image.js
//
// Social preview card for every profile (shown when a profile link is shared
// on LinkedIn, X, Slack, WhatsApp, ...). Next.js wires this file into the
// page's <meta property="og:image"> automatically.
//
// Deliberately uses only text from the profile: name, handle, a short bio and
// the first few skills. It does not fetch the profile picture (a user-supplied
// URL the server would have to download) and never includes the email.

import { ImageResponse } from "next/og";
import { getUserByUsername } from "@/action/user";

export const alt = "Developer portfolio on Angstrom";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#0a1114";
const SURFACE = "#0f1a1e";
const FG = "#eef4f5";
const MUTED = "#8a9aa0";
const ACCENT = "#06d8f9";
const LINE = "#22333a";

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

const frame = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: "60px 72px",
  backgroundColor: BG,
  backgroundImage:
    "radial-gradient(circle at 92% 0%, rgba(6,216,249,0.22) 0%, rgba(10,17,20,0) 55%)",
  color: FG,
};

function GenericCard() {
  return (
    <div style={{ ...frame, justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          fontSize: 150,
          fontWeight: 700,
          color: ACCENT,
          letterSpacing: -4,
        }}
      >
        Angstrom
      </div>
      <div style={{ display: "flex", marginTop: 12, fontSize: 36, color: MUTED }}>
        Developer toolbox and portfolio builder
      </div>
    </div>
  );
}

export default async function Image({ params }) {
  let username = "";
  try {
    username = decodeURIComponent((await params).username);
  } catch {
    return new ImageResponse(<GenericCard />, { ...size });
  }

  let user = null;
  try {
    user = await getUserByUsername(username);
  } catch {
    user = null;
  }
  if (!user) return new ImageResponse(<GenericCard />, { ...size });

  const first = user.firstname || user.username;
  const last = user.lastname || "";
  const longest = Math.max(first.length, last.length);
  const nameSize = longest <= 8 ? 128 : longest <= 11 ? 104 : 84;
  const about = clamp(user.about, 150);
  const skills = (user.skills || []).slice(0, 6);
  const initial = (first[0] || "A").toUpperCase();

  return new ImageResponse(
    (
      <div style={frame}>
        {/* Top row */}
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
              fontSize: 26,
              letterSpacing: 8,
            }}
          >
            ANGSTROM
          </div>
          <div style={{ display: "flex", color: MUTED, fontSize: 24 }}>
            developer portfolio
          </div>
        </div>

        {/* Name block + initial */}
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
              flexDirection: "column",
              maxWidth: 800,
            }}
          >
            <div
              style={{
                display: "flex",
                color: ACCENT,
                fontSize: 28,
                marginBottom: 18,
              }}
            >
              {`@${user.username}`}
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                lineHeight: 0.95,
                fontWeight: 700,
                fontSize: nameSize,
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
                  fontSize: 30,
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
              width: 220,
              height: 220,
              flexShrink: 0,
              border: `2px solid ${ACCENT}`,
              backgroundColor: SURFACE,
              color: ACCENT,
              fontSize: 150,
              fontWeight: 700,
            }}
          >
            {initial}
          </div>
        </div>

        {/* Bottom row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", maxWidth: 760 }}>
            {skills.map((skill) => (
              <div
                key={skill}
                style={{
                  display: "flex",
                  padding: "8px 16px",
                  marginRight: 12,
                  border: `1px solid ${LINE}`,
                  color: MUTED,
                  fontSize: 24,
                }}
              >
                {skill}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", color: ACCENT, fontSize: 24 }}>
            {`${siteHost()}/users/${user.username}`}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
