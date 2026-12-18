// lib/safeUrl.js
//
// Server-only. Checks that a URL is safe for the server, or a headless browser
// running on it, to open.
//
// URLs such as a project's live_url are typed in by profile owners, so it must
// not be possible to point the server at localhost, a private network or a
// cloud metadata address. assertPublicHttpUrl() refuses those.
//
// (The hostname is resolved here and again when the connection is made, so a
// hostile DNS server could still change its answer in between. That needs an
// attacker who controls DNS and only exposes a page's text or screenshot, so
// this is considered enough here.)
import dns from "node:dns/promises";
import net from "node:net";

export function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  const v = ip.toLowerCase();
  if (v === "::" || v === "::1") return true;
  if (v.startsWith("fc") || v.startsWith("fd")) return true; // unique local
  if (/^fe[89ab]/.test(v)) return true; // link local
  if (v.startsWith("::ffff:")) {
    const rest = v.slice(7);
    return net.isIPv4(rest) ? isPrivateIp(rest) : true;
  }
  return false;
}

export async function assertPublicHttpUrl(rawUrl) {
  const url = new URL(rawUrl); // throws on anything that is not a URL
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("unsupported protocol");
  }
  if (url.port && url.port !== "80" && url.port !== "443") {
    throw new Error("unsupported port");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("private host");
  }
  const addresses = net.isIP(host)
    ? [{ address: host }]
    : await dns.lookup(host, { all: true });
  if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) {
    throw new Error("private address");
  }
  return url;
}
