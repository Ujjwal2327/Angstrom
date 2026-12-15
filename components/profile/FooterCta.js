// components/profile/FooterCta.js
//
// `email` is only passed in when the owner turned on "show my email". When
// it is missing, the block points to the first linked profile it can find
// (LinkedIn, then GitHub, then Twitter, then anything else). With neither,
// the contact block is left out and only the end-of-file divider shows.
import Link from "next/link";
import { profiles as profileMeta } from "@/constants";

const PREFERRED = ["linkedin", "github", "twitter"];

function pickContactProfile(profiles) {
  if (!profiles) return null;
  const key =
    PREFERRED.find((k) => profiles[k] && profileMeta[k]) ||
    Object.keys(profiles).find((k) => profiles[k] && profileMeta[k]);
  if (!key) return null;
  return {
    label: profileMeta[key].name,
    href: `${profileMeta[key].base_url}${profiles[key]}`,
  };
}

export default function FooterCta({ email, profiles }) {
  const contactProfile = email ? null : pickContactProfile(profiles);
  const hasContact = Boolean(email || contactProfile);

  const headingClass =
    "block font-black text-[clamp(1.5rem,5vw,3rem)] tracking-tight text-foreground/80 hover:text-primary transition-colors duration-200 leading-tight break-words";

  return (
    <footer className="max-w-5xl mx-auto px-5 sm:px-8 py-24 sm:py-32">
      {/* Horizontal rule with label */}
      <div className={`relative ${hasContact ? "mb-12" : ""}`}>
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center">
          <span className="px-4 bg-background font-mono text-[10px] uppercase tracking-widest text-muted-foreground/50">
            eof
          </span>
        </div>
      </div>

      {hasContact && (
        <div className="text-center space-y-4">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground/50">
            get in touch
          </p>

          {email ? (
            <Link href={`mailto:${email}`} className={headingClass}>
              {email}
            </Link>
          ) : (
            <Link
              href={contactProfile.href}
              target="_blank"
              rel="noopener noreferrer"
              className={headingClass}
            >
              Find me on {contactProfile.label} ↗
            </Link>
          )}

          <p className="text-sm text-muted-foreground/50 font-mono">
            — open to opportunities, collaborations, and interesting
            conversations
          </p>
        </div>
      )}
    </footer>
  );
}
