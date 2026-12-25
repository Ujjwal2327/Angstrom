"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const OPTIONS = [
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
  ["system", "System", Monitor],
];

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // The saved choice is only known in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const Current = OPTIONS.find(([value]) => mounted && value === theme)?.[2] ?? Monitor;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Change theme"
        className="flex size-8 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
      >
        <Current size={18} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {OPTIONS.map(([value, label, Icon]) => (
            <DropdownMenuRadioItem key={value} value={value} className="gap-2">
              <Icon size={16} />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// The same choice as a row of buttons, for the side sheet.
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();

  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-3 gap-1">
      {OPTIONS.map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          aria-pressed={theme === value}
          className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg py-2 text-xs ${theme === value ? "bg-sand text-foreground" : "text-muted-foreground"}`}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
    </div>
  );
}
