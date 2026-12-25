import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function StatusPage({ title, text, children }) {
  return (
    <div className="flex min-h-[calc(100dvh-9rem)] flex-col items-center justify-center text-center">
      <span className="diamond" />
      <h1 className="mt-6 text-4xl sm:text-6xl">{title}</h1>
      <p className="mt-4 max-w-md text-muted-foreground">{text}</p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        {children}
        <Link href="/" className={buttonVariants({ variant: "secondary" })}>Back to home</Link>
      </div>
    </div>
  );
}
