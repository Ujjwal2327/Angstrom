import Link from "next/link";
import { auth } from "@/auth";
import { getUserByEmail, getUserByUsername } from "@/action/user";
import { MagicButton } from "@/components/ui/MagicButton";
import { buttonVariants } from "@/components/ui/button";
import ClaimName from "./ClaimName";
import "@/app/landing.css";

const tools = [
  [
    "Code Differ",
    "/code-differ",
    "Compare two versions side by side in a full editor.",
  ],
  [
    "Code Snapshot",
    "/code-snapshot",
    "Turn code into a clean image or a shareable link.",
  ],
  [
    "JSON Slicer",
    "/json-slicer",
    "Pick the fields you need and copy only those.",
  ],
  [
    "Markdown Editor",
    "/markdown-editor",
    "Write with live preview and generate your GitHub README.",
  ],
];

export default async function Hero() {
  const session = await auth();
  const signedIn = Boolean(session?.user?.email);
  const [me, example] = await Promise.all([
    getUserByEmail(session?.user?.email),
    getUserByUsername(process.env.MY_USERNAME),
  ]);
  const mine = me?.username ? `/users/${me.username}` : null;

  return (
    <div data-landing>
      <section className="px-5 pt-32 text-center sm:pt-40">
        <h1 className="text-5xl leading-[1.05] tracking-tight sm:text-7xl lg:text-[7rem]">
          A portfolio as considered
          <br />
          <em className="text-bronze">as your code.</em>
        </h1>
        <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-[1.375rem]">
          Connect your repos and links, and publish a page that presents your
          work the way it deserves. Four developer tools included.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <MagicButton
            title={mine ? "Your portfolio" : "Create your portfolio"}
            href={mine ?? (signedIn ? "/register" : "/sign-in")}
            position="right"
          />
          {example && !signedIn && (
            <Link
              href={`/users/${example.username}`}
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              See an example
            </Link>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pt-36">
        <div className="mb-14 text-center">
          <span className="diamond" />
          <h2 className="mt-5 text-4xl sm:text-6xl">Four tools, one place</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Free with every account.
          </p>
        </div>
        <div className="grid divide-y divide-border border-y border-border sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {tools.map(([name, href, text]) => (
            <div
              key={href}
              className="flex flex-col items-start px-2 py-10 sm:px-8"
            >
              <h3 className="text-3xl">{name}</h3>
              <p className="mt-3 flex-1 leading-relaxed text-muted-foreground">
                {text}
              </p>
              <Link
                href={href}
                aria-label={`Open ${name}`}
                className="mt-6 border-b border-bronze pb-1 font-normal text-bronze-text"
              >
                Open
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pt-36 text-center">
        <span className="diamond" />
        <h2 className="mt-5 text-4xl sm:text-6xl">
          Your resume, already started
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          It’s built from your portfolio. Keep a version for each job, tailor
          one with any AI, and download it as a PDF or Word file.
        </p>
        <Link
          href={signedIn ? "/resume" : "/sign-in"}
          className={`${buttonVariants({ size: "lg" })} mt-8`}
        >
          Build your resume
        </Link>
      </section>

      <section className="landing-band mt-36 px-5 pt-32 pb-10 text-center">
        <h2 className="text-5xl sm:text-7xl lg:text-[7rem]">
          {mine ? "Your page is live." : "Claim your name."}
        </h2>
        <p className="mt-6 text-xl text-[#a9a18c]">
          Your portfolio lives at a link you can put on a resume.
        </p>
        {mine ? (
          <Link
            href={`${mine}/edit`}
            className="mt-11 inline-block rounded-lg bg-[#f1ebdd] px-8 py-4 font-normal text-[#1f1c19]"
          >
            Edit your portfolio
          </Link>
        ) : (
          <ClaimName signedIn={signedIn} />
        )}
        <div className="mx-auto mt-28 flex max-w-[1200px] justify-between border-t border-[#f1ebdd]/15 pt-7 text-sm text-[#a9a18c]">
          <span>Built with Angstrom</span>
          {!signedIn && <Link href="/sign-in">Sign in with Google</Link>}
        </div>
      </section>
    </div>
  );
}
