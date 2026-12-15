"use client";
// components/navbar/HeaderNav.js
//
// Tool links shown directly in the header from the lg breakpoint up. Below
// that they stay in the menu sheet (TopMenuItemsList) and the command palette.
// Moved from md to lg so the links, search, GitHub icon and account control
// all fit without crowding at tablet widths.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { menuItems } from "@/constants.js";

export default function HeaderNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Tools" className="hidden lg:flex items-center gap-1">
      {menuItems.top.map((item) => {
        const isActive = pathname.startsWith(item.path);
        return (
          <Link
            key={item.path}
            href={item.path}
            aria-current={isActive ? "page" : undefined}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors duration-150 ${
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            }`}
          >
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}
