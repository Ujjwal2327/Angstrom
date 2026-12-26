import BrandIcon from "@/components/BrandIcon";
import Image from "next/image";
import Link from "next/link";
import { default_user_pic, profiles } from "@/constants";
import { resolveUrl } from "@/utils";

const link = "border-b border-bronze pb-1";

export default function ProfileHero({ user, isOwner, isCreator, resumeHref }) {
  const name = [user.firstname, user.lastname].filter(Boolean).join(" ") || user.username;
  const current = user.experience?.find((e) => !e.end || e.end === "Present");

  return (
    <header className="mx-auto grid max-w-[1200px] items-end gap-12 px-5 pt-20 sm:pt-28 lg:grid-cols-[1fr_18rem]">
      <div className="min-w-0">
        <p className="text-bronze-text">
          @{user.username}
          {isCreator && " · creator of Angstrom"}
        </p>
        <h1 className="mt-3 text-5xl leading-none tracking-tight break-words sm:text-8xl lg:text-[7.5rem]">{name}</h1>
        {current && <p className="mt-5 font-display text-3xl font-bold italic text-bronze">{current.position}</p>}
        {user.about && <p className="mt-6 max-w-2xl text-lg leading-relaxed whitespace-pre-wrap text-muted-foreground">{user.about}</p>}
        <div className="mt-8 flex flex-wrap gap-x-7 gap-y-4">
          {Object.keys(user.profiles ?? {}).filter((k) => profiles[k]).sort().map((k) => (
            <Link key={k} href={`${profiles[k].base_url}${user.profiles[k]}`} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-2`}>
              <BrandIcon name={k} src={`/icons/profiles/${k}.svg`} className="size-4" />
              {profiles[k].name}
            </Link>
          ))}
          {resumeHref && (
            <Link href={resumeHref} target={isOwner ? undefined : "_blank"} className={`${link} text-bronze-text`}>Resume</Link>
          )}
          {isOwner ? (
            <Link href={`/users/${user.username}/edit`} className={`${link} text-bronze-text`}>Edit portfolio</Link>
          ) : (
            user.showEmail && <a href={`mailto:${user.email}`} className={`${link} text-bronze-text`}>Say hello</a>
          )}
        </div>
      </div>
      <aside className="flex flex-row items-center gap-6 lg:flex-col lg:items-start">
        {user.pic && (
          <Image src={resolveUrl(user.pic, default_user_pic)} alt={`${name}'s profile picture`} width={288} height={288} priority unoptimized
            className="size-28 rounded-3xl object-cover shadow-lift lg:size-72" />
        )}
        {current && (
          <div className="border-t border-border pt-4 lg:w-full">
            <p className="text-sm text-muted-foreground">Currently</p>
            <p className="mt-1 text-lg">{current.position} at {current.company}</p>
          </div>
        )}
      </aside>
    </header>
  );
}
