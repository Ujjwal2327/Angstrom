import Link from "next/link";
import "@/app/landing.css";

export default function AuthShell({ title, accent, text, children }) {
  return (
    <div data-landing className="-m-10 flex min-h-[calc(100svh-1rem)] flex-col items-center justify-center px-5 pt-32 pb-20 text-center">
      <span className="diamond" />
      <h1 className="mt-6 text-5xl leading-[1.1] sm:text-7xl">
        {title}
        <br />
        <em className="text-bronze">{accent}</em>
      </h1>
      <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">{text}</p>
      <div className="mt-11 w-full max-w-sm space-y-6">{children}</div>
      <Link href="/" className="mt-12 border-b border-bronze pb-1 text-sm text-bronze-text">
        Back to home
      </Link>
    </div>
  );
}
