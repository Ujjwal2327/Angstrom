// The little the navbar needs to know about the visitor. Asked for by the
// browser, so that pages do not have to wait for (or be rendered per) visitor.
import { auth } from "@/auth";
import { getUserByEmail } from "@/action/user";
import { NextResponse } from "next/server";

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET() {
  try {
    const session = await auth();
    const email = session?.user?.email;
    if (!email) return reply({ signedIn: false });

    const user = await getUserByEmail(email, true);
    const { username, firstname, lastname, pic } = user ?? {};
    return reply({ signedIn: true, username, firstname, lastname, pic });
  } catch (error) {
    console.error("[api/me]", error);
    return reply({ error: "Could not load your account." }, 500);
  }
}
