import { auth } from "@/auth";
import RegisterForm from "@/components/forms/RegisterForm";
import AuthShell from "@/components/auth/AuthShell";

export function generateMetadata() {
  return {
    title: "Choose Username | Angstrom",
    description: "Pick a username to complete your Angstrom registration.",
  };
}

export default async function RegisterPage() {
  const session = await auth();

  return (
    <AuthShell title="Claim your" accent="name." text="Your portfolio will live at angstrom.vercel.app/users/yourname">
      <div className="text-left">
        <RegisterForm session={session} />
      </div>
    </AuthShell>
  );
}
