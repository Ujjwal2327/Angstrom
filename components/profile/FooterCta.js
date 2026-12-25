// components/profile/FooterCta.js
//
// `email` is only passed in when the owner turned on "show my email". When
// it is missing, the block points to the first linked profile it can find
// (LinkedIn, then GitHub, then Twitter, then anything else). With neither,
// the contact block is left out and only the end-of-file divider shows.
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

  if (!hasContact) return <footer className="h-32" />;

  return (
    <footer className="mx-auto max-w-[1200px] px-3 pt-36 pb-6">
      <div className="rounded-4xl bg-[#1f1c19] bg-[radial-gradient(60%_80%_at_10%_0%,rgb(201_169_106/0.25),transparent)] px-6 py-24 text-center text-[#f1ebdd]">
        <h2 className="text-5xl sm:text-7xl">Get in touch</h2>
        <p className="mt-5 text-lg text-[#a9a18c]">Open to opportunities and good conversations.</p>
        <a
          href={email ? `mailto:${email}` : contactProfile.href}
          {...(!email && { target: "_blank", rel: "noopener noreferrer" })}
          className="mt-10 inline-block max-w-full break-words rounded-lg bg-[#f1ebdd] px-8 py-4 text-[#1f1c19]"
        >
          {email || `Find me on ${contactProfile.label}`}
        </a>
      </div>
    </footer>
  );
}
