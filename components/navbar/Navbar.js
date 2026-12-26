"use client";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import TopMenuItemsList from "./TopMenuItemsList";
import BottomMenuItemsList from "./BottomMenuItemsList";
import HeaderNav from "./HeaderNav";
import CommandPalette from "./CommandPalette";
import AccountMenu from "./AccountMenu";
import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { refreshMe, useMe } from "@/stores/useStore";
import Logo from "../Logo";
import Spinner from "@/components/ui/Spinner";
import ThemeToggle, { ThemeSwitch } from "./ThemeToggle";

// Pages where signing in or out, registering or renaming happens. The navbar
// stays mounted between pages, so it asks again after leaving one of these.
const CHANGES_ACCOUNT = /^\/(sign-in|sign-out|register)$|\/edit$/;

function HeaderAccount({ me }) {
  if (!me) return <div className="hidden lg:flex h-8 w-20 items-center justify-center"><Spinner /></div>;
  if (!me.signedIn) return <AccountMenu state="signed-out" />;
  if (!me.username) return <AccountMenu state="unregistered" />;

  const name =
    [me.firstname, me.lastname].filter(Boolean).join(" ").trim() || me.username;

  return (
    <AccountMenu state="member" username={me.username} pic={me.pic} name={name} />
  );
}

export default function Navbar() {
  const me = useMe();
  const pathname = usePathname();
  const previous = useRef(pathname);

  useEffect(() => {
    const from = previous.current;
    previous.current = pathname;
    if (from !== pathname && (CHANGES_ACCOUNT.test(from) || me?.failed)) refreshMe();
  }, [pathname, me]);

  return (
    <header className="site-nav fixed top-0 inset-x-0 z-50 h-14 glass border-b border-border/50">
      <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left — logo + wordmark, then tool links from lg up */}
        <div className="flex items-center gap-6 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 flex-shrink-0 group"
            aria-label="Angstrom home"
          >
            <Logo />
            <span className="font-display font-bold text-sm tracking-wide text-foreground group-hover:text-primary transition-colors duration-200">
              Angstrom
            </span>
          </Link>
          <HeaderNav />
        </div>

        {/* Right — command palette, GitHub link, account (lg+), menu (<lg) */}
        <div className="flex items-center gap-3">
          <CommandPalette signedIn={Boolean(me?.signedIn)} />
          <div className="hidden lg:block">
            <ThemeToggle />
          </div>

          {/* Desktop: sign in / avatar menu. Hidden below lg. */}
          <HeaderAccount me={me} />

          {/* Below lg only: the header has no room for tool links or the
              account control there, so everything lives in this sheet. */}
          <Sheet>
            <SheetTrigger
              className="lg:hidden flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground transition-colors duration-200"
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </SheetTrigger>

            <SheetContent side="left" className="w-72 p-0 border-border/60">
              <div className="flex flex-col h-full">
                {/* Sheet header */}
                <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border/60">
                  <SheetClose asChild>
                    <Link
                      href="/"
                      className="flex items-center gap-2.5 group"
                      aria-label="Angstrom home"
                    >
                      <Logo />
                      <span className="font-display font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                        Angstrom
                      </span>
                    </Link>
                  </SheetClose>
                </div>

                {/* Navigation items */}
                <div className="flex-1 overflow-y-auto py-3 px-3">
                  <TopMenuItemsList />
                </div>

                <div className="border-t border-border/60 px-3 py-3">
                  <ThemeSwitch />
                </div>

                {/* Bottom: auth actions */}
                <div className="border-t border-border/60 px-3 py-3">
                  {me ? (
                    <BottomMenuItemsList me={me} />
                  ) : (
                    <div className="flex h-10 items-center justify-center"><Spinner /></div>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
