import { auth } from "@/auth";
import SignOut from "@/components/auth/SignOut";
import AuthShell from "@/components/auth/AuthShell";
import { redirect } from "next/navigation";

export function generateMetadata() {
  return { title: "Sign Out | Angstrom", description: "Sign out from your Angstrom account." };
}

export default async function SignOutPage() {
  const session = await auth();
  if (!session) redirect("/sign-in");
  const name = session.user?.name?.split(" ")[0] || "there";

  return (
    <AuthShell title="See you soon," accent={`${name}.`} text="Your portfolio stays online after you sign out.">
      <SignOut isFull />
    </AuthShell>
  );
}
