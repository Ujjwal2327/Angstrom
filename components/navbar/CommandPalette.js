"use client";
// components/navbar/CommandPalette.js
//
// Ctrl/⌘ K palette built directly on cmdk (already in package.json) inside
// the existing Dialog, so no new shadcn component is needed.
//
// The signed-in person's username lives in the zustand store, but nothing
// fills it until the menu sheet is opened (BottomMenuItemsList only mounts
// then). So the first time the palette opens for a signed-in visitor with an
// empty store, it loads /api/user itself.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Command } from "cmdk";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BookOpen,
  Braces,
  FileText,
  Home,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Search,
  SquareDashedBottomCode,
  Sun,
  UserCircle,
} from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { menuItems } from "@/constants.js";
import useStore from "@/stores/useStore";
import { readJson } from "@/lib/readJson";
import "./CommandPalette.css";

const REPO_URL = "https://github.com/Ujjwal2327/Angstrom";

const TOOL_ICONS = {
  "/code-differ": BookOpen,
  "/code-snapshot": SquareDashedBottomCode,
  "/json-slicer": Braces,
  "/markdown-editor": FileText,
};

const TOOL_KEYWORDS = {
  "/code-differ": ["diff", "compare", "changes"],
  "/code-snapshot": ["screenshot", "image", "export", "carbon", "ray"],
  "/json-slicer": ["json", "filter", "extract"],
  "/markdown-editor": ["readme", "md", "mermaid"],
};

function Item({ icon: Icon, label, hint, keywords, onSelect }) {
  return (
    <Command.Item
      value={label}
      keywords={keywords}
      onSelect={onSelect}
      className="cmdk-item"
    >
      <Icon size={16} className="cmdk-icon" />
      <span className="cmdk-label">{label}</span>
      {hint ? <span className="cmdk-hint">{hint}</span> : null}
    </Command.Item>
  );
}

export default function CommandPalette({ signedIn }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { user, setUser } = useStore();
  const [open, setOpen] = useState(false);
  const [shortcut, setShortcut] = useState("");

  // Global shortcut. Skipped inside Monaco, where Ctrl+K starts a chord.
  useEffect(() => {
    const isApple = /Mac|iPhone|iPad/i.test(
      navigator.platform || navigator.userAgent || "",
    );
    setShortcut(isApple ? "⌘ K" : "Ctrl K");

    const onKeyDown = (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
      if (e.target instanceof Element && e.target.closest(".monaco-editor")) {
        return;
      }
      e.preventDefault();
      setOpen((current) => !current);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Load the username once, the first time the palette opens.
  useEffect(() => {
    if (!open || !signedIn || user) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await readJson(await fetch("/api/user"));
        if (!cancelled && data.user) setUser(data.user);
      } catch {
        // The palette still works without account items.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, signedIn, user, setUser]);

  const run = useCallback(
    (action) => () => {
      setOpen(false);
      action();
    },
    [],
  );
  const go = (path) => run(() => router.push(path));

  const username = user?.username;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="flex items-center gap-2 h-8 px-2.5 border border-border/60 bg-background/40 text-muted-foreground hover:text-foreground hover:border-border transition-colors duration-150 text-xs"
      >
        <Search size={14} />
        <span className="hidden lg:inline">Search</span>
        {shortcut && (
          <kbd className="hidden md:inline font-mono text-[0.65rem] text-muted-foreground/70 border border-border/60 px-1.5 py-0.5">
            {shortcut}
          </kbd>
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
          <DialogTitle className="sr-only">Command palette</DialogTitle>
          <DialogDescription className="sr-only">
            Search pages and actions, then press Enter to run one.
          </DialogDescription>

          <Command loop className="cmdk-root">
            <div className="cmdk-input-row">
              <Search size={16} className="cmdk-icon" />
              <Command.Input
                autoFocus
                placeholder="Search tools and actions…"
                className="cmdk-input"
              />
            </div>

            <Command.List className="cmdk-list">
              <Command.Empty className="cmdk-empty">
                Nothing matches that search.
              </Command.Empty>

              <Command.Group heading="Go to">
                <Item
                  icon={Home}
                  label="Home"
                  hint="/"
                  keywords={["start", "landing"]}
                  onSelect={go("/")}
                />
                {menuItems.top.map((tool) => (
                  <Item
                    key={tool.path}
                    icon={TOOL_ICONS[tool.path] || FileText}
                    label={tool.name}
                    hint={tool.path}
                    keywords={TOOL_KEYWORDS[tool.path]}
                    onSelect={go(tool.path)}
                  />
                ))}
              </Command.Group>

              <Command.Group heading="Account">
                {signedIn && username && (
                  <>
                    <Item
                      icon={UserCircle}
                      label="My profile"
                      keywords={["portfolio", username]}
                      onSelect={go(`/users/${username}`)}
                    />
                    <Item
                      icon={Pencil}
                      label="Edit portfolio"
                      keywords={["update", "profile", "email", "username"]}
                      onSelect={go(`/users/${username}/edit`)}
                    />
                  </>
                )}
                {signedIn ? (
                  <Item
                    icon={LogOut}
                    label="Sign out"
                    keywords={["log out", "logout"]}
                    onSelect={go("/sign-out")}
                  />
                ) : (
                  <Item
                    icon={LogIn}
                    label="Sign in with Google"
                    keywords={["log in", "login", "register"]}
                    onSelect={go("/sign-in")}
                  />
                )}
              </Command.Group>

              <Command.Group heading="Appearance">
                <Item
                  icon={Sun}
                  label="Theme: Light"
                  keywords={["appearance"]}
                  onSelect={run(() => setTheme("light"))}
                />
                <Item
                  icon={Moon}
                  label="Theme: Dark"
                  keywords={["appearance"]}
                  onSelect={run(() => setTheme("dark"))}
                />
                <Item
                  icon={Monitor}
                  label="Theme: System"
                  keywords={["appearance", "auto"]}
                  onSelect={run(() => setTheme("system"))}
                />
              </Command.Group>

              <Command.Group heading="Project">
                <Item
                  icon={FaGithub}
                  label="View source on GitHub"
                  keywords={["repo", "code"]}
                  onSelect={run(() =>
                    window.open(REPO_URL, "_blank", "noopener,noreferrer"),
                  )}
                />
              </Command.Group>
            </Command.List>

            <div className="cmdk-footer" aria-hidden="true">
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd> move
              </span>
              <span>
                <kbd>↵</kbd> open
              </span>
              <span>
                <kbd>esc</kbd> close
              </span>
            </div>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
