"use client";
// components/navbar/AccountMenu.js
//
// Desktop-only (lg and up) account controls for the header. Below lg the
// menu sheet (BottomMenuItemsList) still handles all of this, so every
// element here is hidden below that breakpoint.
//
// Three states, decided by Navbar.js on the server so there is no
// fetch-then-flicker on the client:
//   signed-out   -> "Sign in" button
//   member       -> avatar dropdown: My portfolio / Edit portfolio / Sign out
//   unregistered -> signed in with Google but no username yet. The proxy
//                   normally sends these people to /register, so this is
//                   just a safe fallback that still lets them sign out.

import Link from "next/link";
import { FileText, LogIn, LogOut, Pencil, UserCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { default_user_pic } from "@/constants.js";
import { extractFirstLetters, resolveUrl } from "@/utils";

const buttonBase =
  "hidden lg:inline-flex items-center gap-2 h-8 px-3 text-xs transition-colors duration-150";

export default function AccountMenu({ state, username, pic, name }) {
  if (state === "signed-out") {
    return (
      <Link
        href="/sign-in"
        className={`${buttonBase} bg-primary text-primary-foreground hover:bg-primary/90 font-medium`}
        aria-label="Sign in with Google"
      >
        <LogIn size={14} />
        Sign in
      </Link>
    );
  }

  if (state === "unregistered") {
    return (
      <Link
        href="/sign-out"
        className={`${buttonBase} border border-border/60 text-muted-foreground hover:text-destructive hover:border-destructive/40`}
        aria-label="Sign out"
      >
        <LogOut size={14} />
        Sign out
      </Link>
    );
  }

  const displayName = name || username;

  return (
    <div className="hidden lg:block">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Open account menu"
            className="flex items-center gap-2 h-8 pl-1 pr-2 border border-border/60 bg-background/40 hover:border-border text-muted-foreground hover:text-foreground transition-colors duration-150 text-xs"
          >
            <Avatar className="size-6">
              <AvatarImage src={resolveUrl(pic, default_user_pic)} alt="" />
              <AvatarFallback className="text-[10px]">
                {extractFirstLetters(displayName || "?")}
              </AvatarFallback>
            </Avatar>
            <span className="hidden xl:inline max-w-28 truncate font-medium">
              {displayName}
            </span>
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <div className="px-2 py-2">
            <p className="text-sm font-medium truncate">{displayName}</p>
            <p className="text-[0.7rem] text-muted-foreground truncate">
              @{username}
            </p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link
              href={`/users/${username}`}
              className="flex items-center gap-2 cursor-pointer"
            >
              <UserCircle size={15} />
              My portfolio
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link
              href={`/users/${username}/edit`}
              className="flex items-center gap-2 cursor-pointer"
            >
              <Pencil size={15} />
              Edit portfolio
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/resume" className="flex items-center gap-2 cursor-pointer">
              <FileText size={15} />
              My resumes
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link
              href="/sign-out"
              className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive"
            >
              <LogOut size={15} />
              Sign out
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
