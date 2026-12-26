// Which platform a link belongs to, for its default text and its icon.
import { profiles } from "@/constants";

const host = (url) => {
  try {
    return new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

const ALIASES = { "x.com": "twitter", "youtu.be": "youtube", "discord.com": "discord" };
const HOSTS = { ...Object.fromEntries(Object.entries(profiles).map(([key, p]) => [host(p.base_url), key])), ...ALIASES };

// "portfolio" for an Angstrom page, "website" for anything unknown.
export const siteOf = (url) => HOSTS[host(url)] || (/\/users\/[^/]+\/?$/.test(url) ? "portfolio" : "website");

export function profileFor(url) {
  const key = siteOf(url);
  const short = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return { text: profiles[key]?.name || (key === "portfolio" ? "Portfolio" : short), url };
}
