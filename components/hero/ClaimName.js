"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ClaimName({ signedIn }) {
  const [name, setName] = useState("");
  const router = useRouter();

  function claim(e) {
    e.preventDefault();
    try {
      if (name) sessionStorage.setItem("claimedName", name);
    } catch {}
    router.push(signedIn ? "/register" : "/sign-in");
  }

  return (
    <form
      onSubmit={claim}
      className="mx-auto mt-11 flex w-fit max-w-full flex-col items-center gap-3 rounded-4xl bg-[#f1ebdd] p-2 text-[#1f1c19] sm:flex-row sm:rounded-lg sm:pl-8"
    >
      <label className="flex min-w-0 items-baseline px-3 pt-3 text-sm sm:p-0 sm:text-lg">
        <span className="text-[#6e675d]">angstrom.vercel.app/users/</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.replace(/[^a-z0-9_-]/gi, "").toLowerCase())}
          maxLength={15}
          placeholder="yourname"
          aria-label="Choose your username"
          className="w-24 min-w-0 border-b sm:w-32 border-[#bfb59f] bg-transparent outline-none placeholder:text-[#8c8478]"
        />
      </label>
      <button className="surface-satin cursor-pointer rounded-lg px-8 py-4 font-normal">
        Claim it
      </button>
    </form>
  );
}
