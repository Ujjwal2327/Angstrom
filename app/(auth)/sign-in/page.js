import { auth } from "@/auth";
import GoogleSignIn from "@/components/auth/GoogleSignIn";
import AuthShell from "@/components/auth/AuthShell";
import { redirect } from "next/navigation";

export function generateMetadata() {
  return {
    title: "Sign In | Angstrom",
    description: "Sign in to access your Angstrom developer portfolio and tools.",
  };
}

export default async function SignInPage() {
  const session = await auth();
  if (session) redirect("/");

  return (
    <AuthShell title="Welcome to" accent="Angstrom." text="Sign in to build your portfolio. New here? The same button creates your account.">
      <GoogleSignIn isFull />
      <p className="text-sm text-muted-foreground">No password to remember. Free to use.</p>
    </AuthShell>
  );
}
