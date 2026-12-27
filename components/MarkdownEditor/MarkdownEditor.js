"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  useId,
  createContext,
  useContext,
  memo,
} from "react";
import {
  Bold,
  CircleHelp,
  Code,
  Columns2,
  Copy,
  Heading,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Maximize,
  MessageSquareCode,
  Minus,
  Moon,
  PanelLeft,
  PanelRight,
  Quote,
  RotateCcw,
  Rows2,
  Send,
  SquareCode,
  Strikethrough,
  Sun,
  Table,
  WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import "./MarkdownEditor.css";
// One build of the editor, limited to the common code languages. This whole
// file is loaded on demand by MarkdownEditorLoader.js.
import MDEditor, {
  getCommands,
  getExtraCommands,
} from "@uiw/react-md-editor/common";
import { getCodeString } from "rehype-rewrite";
import { useTheme } from "next-themes";
import Loader from "@/components/ui/Loader";
import Spinner from "@/components/ui/Spinner";
import { GOLD_ICONS, iconFile } from "@/lib/goldIcons";
import { profiles } from "@/constants";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useRouter } from "next/navigation";
import { useMe } from "@/stores/useStore";
import { readJson } from "@/lib/readJson";

// One icon family for the whole toolbar, in place of the library's glyphs.
const TOOLBAR_ICONS = {
  bold: Bold,
  italic: Italic,
  strikethrough: Strikethrough,
  hr: Minus,
  title: Heading,
  link: Link2,
  quote: Quote,
  code: Code,
  codeBlock: SquareCode,
  comment: MessageSquareCode,
  image: ImageIcon,
  table: Table,
  "unordered-list": List,
  "ordered-list": ListOrdered,
  "checked-list": ListChecks,
  help: CircleHelp,
  edit: PanelLeft,
  live: Columns2,
  preview: PanelRight,
  fullscreen: Maximize,
};

const defaultMarkdownValue = `<!-- Project Readme Templates: https://www.readme-templates.com/-->

# Markdown Editor
Welcome to the Markdown Editor! This example showcases various Markdown features.

## Headers
You can create headers using \`#\` for H1, \`##\` for H2, and so on.

### H3 Example

## Formatting
- **Bold text**: \`**This is bold**\`
- _Italic text_: \`_This is italic_\`
- ~~Strikethrough~~: \`~~This is strikethrough~~\`

## Lists
- Item 1
- Item 2
  - Subitem 1

1. First item
2. Second item

## Links
[OpenAI](https://www.openai.com)

## Images
![Markdown Logo](https://markdown-here.com/img/icon256.png)

## Inline Code
Inline code: \`console.log('Hello, Markdown!');\`

## Code block:
\`\`\`javascript
function greet() {
    console.log('Hello, world!');
}
\`\`\`

## Blockquotes
> This is a blockquote.

## Task List
- [x] Task 1
- [ ] Task 2

## Tables
| Header 1 | Header 2 |
|----------|----------|
| Row 1    | Row 2    |

## UML diagrams

\`\`\`mermaid
sequenceDiagram
Alice ->> Bob: Hello Bob, how are you?
Bob-->>John: How about you John?
Bob--x Alice: I am good thanks!
\`\`\`
`;

// ── Draft autosave ──────────────────────────────────────────────────────────
// The draft lives in this browser only. Storage can be missing or throw
// (private windows, blocked site data), so every access is wrapped and the
// editor works the same without it.
const DRAFT_KEY = "angstrom:markdown-draft";
const DRAFT_SAVE_DELAY_MS = 500;

function readDraft() {
  try {
    return window.localStorage.getItem(DRAFT_KEY);
  } catch {
    return null;
  }
}

function writeDraft(text) {
  try {
    window.localStorage.setItem(DRAFT_KEY, text);
  } catch {
    // Storage full or unavailable: skip, the editor still works.
  }
}

// Read straight from the GitHub repo, so they work before any deploy.
const ICON_BASE =
  "https://raw.githubusercontent.com/Ujjwal2327/Angstrom/HEAD/public/icons/gold/";
const icon = (name) => {
  const file = iconFile(name);
  return `<img src="${ICON_BASE}${GOLD_ICONS.has(file) ? file : "generic"}.svg" alt="${name}" width="30" height="30" title="${name}" />`;
};

// The preview loads the same files locally, so it works before you deploy.
const PreviewImage = ({ node, src, ...props }) => (
  <img
    {...props}
    src={src?.replace(ICON_BASE, "/icons/gold/")}
    style={
      props.width
        ? {
            width: Number(props.width),
            height: Number(props.height),
            display: "inline-block",
          }
        : undefined
    }
  />
);

const plain = (text) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[^\p{L}\p{N}]+/gu, "")
    .toLowerCase();

// Where each of the given character positions sits inside a textarea, which
// cannot be asked directly: lay the same text out in a hidden copy and measure.
let measured = { key: "", tops: [] };
function textareaTops(area, offsets) {
  const key = `${area.clientWidth}:${area.value}`;
  if (key === measured.key) return measured.tops;
  const style = getComputedStyle(area);
  const copy = document.createElement("div");
  for (const name of [
    "fontFamily",
    "fontSize",
    "fontWeight",
    "fontVariantLigatures",
    "letterSpacing",
    "lineHeight",
    "tabSize",
    "whiteSpace",
    "wordBreak",
    "overflowWrap",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
  ]) {
    copy.style[name] = style[name];
  }
  Object.assign(copy.style, {
    position: "absolute",
    top: "0",
    left: "-9999px",
    visibility: "hidden",
    boxSizing: "border-box",
    width: `${area.clientWidth}px`,
  });
  let done = 0;
  const marks = offsets.map((at) => {
    const mark = document.createElement("span");
    copy.append(area.value.slice(done, at), mark);
    done = at;
    return mark;
  });
  copy.append(area.value.slice(done));
  document.body.append(copy);
  measured = { key, tops: marks.map((mark) => mark.offsetTop) };
  copy.remove();
  return measured.tops;
}

// [source position, preview position] for every heading found on both sides.
function headingPoints(input, preview) {
  const found = [...input.value.matchAll(/^#{1,6} +(.+)$/gm)].map((m) => ({
    at: m.index,
    name: plain(m[1]),
  }));
  const tops = textareaTops(
    input,
    found.map((f) => f.at),
  );
  const topOf = (element, pane) =>
    element.getBoundingClientRect().top -
    pane.getBoundingClientRect().top +
    pane.scrollTop;

  const points = [[0, 0]];
  let next = 0;
  for (const heading of preview.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
    const name = plain(heading.textContent);
    const j = found.findIndex((f, k) => k >= next && f.name === name);
    if (j < 0) continue;
    next = j + 1;
    points.push([tops[j], topOf(heading, preview)]);
  }
  const end = (pane) => pane.scrollHeight - pane.clientHeight;
  // Headings near the bottom cannot reach the top, so stop at the last scroll position.
  return [
    ...points.filter(([x, y]) => x < end(input) && y < end(preview)),
    [end(input), end(preview)],
  ];
}

// One gold for every generated card, matching the icons.
const GOLD = "b88a3e";
const STREAK_COLORS = [
  "ring",
  "fire",
  "currStreakNum",
  "sideNums",
  "currStreakLabel",
  "sideLabels",
  "dates",
  "stroke",
  "border",
]
  .map((part) => `${part}=${GOLD}`)
  .join("&");
const STATS_COLORS = [
  "title_color",
  "text_color",
  "icon_color",
  "ring_color",
  "border_color",
]
  .map((part) => `${part}=${GOLD}`)
  .join("&");

function generateGitHubReadme(user) {
  const {
    username,
    email,
    firstname,
    lastname,
    about,
    profiles: userProfiles = {},
    skills = [],
    projects = [],
    experience = [],
  } = user;

  const githubUsername = userProfiles.github || "github_username";
  const fullname =
    [firstname, lastname].filter(Boolean).join(" ").trim() ||
    githubUsername ||
    username;

  let readme = `<!-- ${githubUsername}/README.md -->\n<!-- Basic Customization Required -->\n\n`;

  const introSections = [
    `<div align="center">\n\n`,
    `<img src="https://komarev.com/ghpvc/?username=${githubUsername}&color=${GOLD}" align="right" />\n<br/>\n\n`,
    `![Intro](https://readme-typing-svg.herokuapp.com/?font=Righteous&color=${GOLD}&size=35&center=true&vCenter=true&duration=4000&lines=Hi+There!+👋;+I'm+${fullname.replace(/ /g, "+")}!)\n\n`,
    about ? `### ${about}\n\n` : "",
    `### [🔗 Portfolio](https://angstrom.vercel.app/users/${username}) | [📧 Email](mailto:${email})\n\n`,
    `</div>\n\n\n---  \n\n\n`,
  ];
  readme += introSections.join("");

  if (Object.keys(userProfiles).length > 0) {
    readme += `## 🧑‍💻 Profiles\n`;
    const profileIcons = Object.entries(userProfiles)
      .filter(([key]) => profiles[key])
      .map(
        ([key, handle]) =>
          `[${icon(key)}](${profiles[key].base_url}${handle})&nbsp;`,
      )
      .join("\n");
    readme += profileIcons + "\n\n\n---  \n\n\n";
  }

  if (skills.length) {
    readme += `## ✨ Tech Stack\n`;
    const skillIcons = skills.map((skill) => `${icon(skill)}&nbsp;`).join("\n");
    readme += skillIcons + "\n\n\n---  \n\n\n";
  }

  if (experience.length) {
    readme += `## 💼 Experience  \n`;
    readme +=
      experience
        .map(
          (exp) =>
            `### 🌟 ${exp.position} @ ${exp.company_url ? `[${exp.company}](${exp.company_url})` : exp.company}\n- [ ${exp.start} - ${exp.end || "Present"} ]${exp.about ? `\n- ${exp.about}` : ""}`,
        )
        .join("\n\n") + "\n\n\n---  \n\n\n";
  }

  if (projects.length) {
    readme += `## 📁 Projects\n`;
    readme +=
      projects
        .map(
          (project) =>
            `### 🌟 ${project.name}${project.code_url ? ` | [Code](${project.code_url})` : ""}${
              project.code_url !== project.live_url
                ? ` | [Live](${project.live_url})`
                : ""
            }\n- ${project.about}`,
        )
        .join("\n\n") + "\n\n\n---  \n\n\n";
  }

  readme += `## 🔥 GitHub Streak  \n`;
  readme += `<div align="center">\n\n![${fullname}'s GitHub Streak](https://streak-stats.demolab.com?user=${githubUsername}&theme=transparent&${STREAK_COLORS})\n\n</div>\n\n\n---  \n\n\n`;

  const baseStatsUrl = `https://github-stats-extended.vercel.app/api?username=${githubUsername}&theme=transparent&show_icons=true&${STATS_COLORS}`;
  readme += `## 🚀 GitHub Stats\n<div align="center">\n\n`;
  [
    `&hide=contribs,prs&rank_icon=github`,
    ``,
    `&show=reviews,discussions_started,discussions_answered,prs_merged,prs_merged_percentage&rank_icon=percentile`,
  ].forEach((opt) => {
    readme += `![${fullname}'s GitHub stats](${baseStatsUrl}${opt})\n\n`;
  });
  readme += `</div>\n\n\n---  \n\n\n`;

  readme += `<div align="center">\n\n### ⭐️ Thanks for stopping by!\n\n</div>\n`;
  return readme;
}

// Defined outside the editor so React keeps diagrams mounted while you type;
// a diagram is redrawn only when its own source changes. Mermaid is large, so
// it is downloaded only when a document actually contains a diagram.
function MermaidRenderer({ code }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [svg, setSvg] = useState("");
  const [error, setError] = useState(null);
  const containerRef = useRef(null);
  // The diagram library is large: wait until a diagram is about to be seen.
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setSeen(true),
      { rootMargin: "200px" },
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return;
    let mounted = true;
    const render = async () => {
      try {
        const { default: mermaid } = await import("mermaid");
        if (!mounted) return;
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
        const { svg: rendered } = await mermaid.render(`mermaid-${id}`, code);
        if (mounted) {
          setSvg(rendered);
          setError(null);
        }
      } catch (err) {
        if (mounted) setError(err.message);
      }
    };
    render();
    return () => {
      mounted = false;
    };
  }, [seen, code, id]);

  useEffect(() => {
    if (svg && containerRef.current) containerRef.current.innerHTML = svg;
  }, [svg, error]);

  return (
    <>
      {error && (
        <div className="mermaid-error">Error rendering diagram: {error}</div>
      )}
      {!error && !svg && <Loader />}
      <div
        ref={containerRef}
        className="mermaid-container"
        hidden={Boolean(error)}
      />
    </>
  );
}

function CodeRenderer({ inline, children = [], className, ...props }) {
  const isMermaid =
    className && /^language-mermaid/.test(className.toLowerCase());
  if (isMermaid) {
    const code = children
      ? getCodeString(props.node.children)
      : children[0] || "";
    return <MermaidRenderer code={code} />;
  }
  return <code className={className}>{children}</code>;
}

const PREVIEW_COMPONENTS = { code: CodeRenderer, img: PreviewImage };

// Turning markdown into HTML is the slow part of typing, so the preview gets
// the text only after a short pause, and renders only when that text changes.
const PreviewText = createContext("");

const RenderedMarkdown = memo(function RenderedMarkdown({ source }) {
  return <MDEditor.Markdown source={source} components={PREVIEW_COMPONENTS} />;
});

function LivePreview() {
  const source = useContext(PreviewText);
  const ref = useRef(null);
  // Scroll sync and the layout styles need a .w-md-editor-preview element. Add
  // the class only if the library has not already wrapped us in one.
  const [needsClass, setNeedsClass] = useState(false);
  useEffect(() => {
    setNeedsClass(!ref.current.parentElement.closest(".w-md-editor-preview"));
  }, []);
  return (
    <div ref={ref} className={needsClass ? "w-md-editor-preview" : undefined}>
      <RenderedMarkdown source={source} />
    </div>
  );
}

const renderPreview = () => <LivePreview />;

// Longer documents take longer to render, so wait a little longer for them.
function useDebounced(text) {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const wait = Math.min(150 + text.length / 100, 600);
    const timer = setTimeout(() => setSettled(text), wait);
    return () => clearTimeout(timer);
  }, [text]);
  return settled;
}

export default function MarkdownEditor() {
  const router = useRouter();
  // The full profile is only needed to generate a README, and loads after the
  // editor is already usable.
  const me = useMe();
  const [user, setUser] = useState(null);
  const [profileFailed, setProfileFailed] = useState(false);
  useEffect(() => {
    if (!me?.username) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await readJson(await fetch("/api/user"));
        if (!data.user) throw new Error(data.error);
        if (!cancelled) setUser(data.user);
      } catch (error) {
        if (cancelled) return;
        setProfileFailed(true);
        toast.error(error.message || "Couldn't load your profile.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [me?.username]);
  const [value, setValue] = useState(defaultMarkdownValue);
  const valueRef = useRef(value);
  valueRef.current = value;
  const previewText = useDebounced(value);
  // False until the saved draft (if any) has been read. Saving waits for it,
  // so the template can never overwrite a draft on the first render.
  const [draftReady, setDraftReady] = useState(false);
  // Follow the site theme; the toolbar button overrides it for this visit.
  const { resolvedTheme } = useTheme();
  const [chosen, setChosen] = useState(null);
  const theme = chosen ?? resolvedTheme;
  useEffect(() => setChosen(null), [resolvedTheme]);
  const [previewMode, setPreviewMode] = useState("edit");

  // Restore the last draft once, after mount (localStorage does not exist
  // during server rendering, so this cannot be the initial state).
  useEffect(() => {
    const saved = readDraft();
    if (saved !== null) {
      setValue(saved);
      if (saved.trim() && saved !== defaultMarkdownValue) {
        // A fixed id: if this effect runs twice, there is still one toast.
        toast.info("Restored your last draft.", { id: "markdown-draft" });
      }
    }
    setDraftReady(true);
  }, []);

  // Save shortly after typing stops. Closing or reloading the tab inside
  // that delay is covered by the pagehide listener, which saves right away.
  useEffect(() => {
    if (!draftReady) return;
    const flush = () => writeDraft(value);
    const timer = setTimeout(flush, DRAFT_SAVE_DELAY_MS);
    window.addEventListener("pagehide", flush);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", flush);
    };
  }, [value, draftReady]);

  useEffect(() => {
    if (theme) document.documentElement.setAttribute("data-color-mode", theme);
  }, [theme]);

  const handleResize = useCallback(() => {
    setPreviewMode(window.innerWidth >= 768 ? "live" : "edit");
  }, []);

  useEffect(() => {
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [handleResize]);

  const handleReset = useCallback(() => {
    setValue((v) => (v === defaultMarkdownValue ? "" : defaultMarkdownValue));
  }, []);

  const themeToggleCommand = useMemo(
    () => ({
      name: "theme-toggle",
      keyCommand: "themeToggle",
      buttonProps: { "aria-label": "Toggle theme", title: "Toggle theme" },
      icon: <span>{theme === "light" ? <Sun /> : <Moon />}</span>,
      execute: () => setChosen(theme === "light" ? "dark" : "light"),
    }),
    [theme],
  );

  const copyCommand = useMemo(
    () => ({
      name: "copy",
      keyCommand: "copyMarkdown",
      buttonProps: {
        "aria-label": "Copy markdown",
        title: "Copy markdown (ctrl + a + c)",
      },
      icon: <Copy className="w-4 h-4" />,
      execute: () => {
        navigator.clipboard.writeText(valueRef.current).then(() => {
          toast.success("Markdown copied to clipboard!");
        });
      },
    }),
    [],
  );

  const resetCommand = useMemo(
    () => ({
      name: "reset",
      keyCommand: "reset",
      buttonProps: {
        "aria-label": "Reset editor content",
        title: "Reset editor content",
      },
      icon: <RotateCcw className="w-4 h-4" />,
      execute: handleReset,
    }),
    [handleReset],
  );

  const divider = useMemo(
    () => ({
      name: "divider",
      keyCommand: "divider",
      buttonProps: { "aria-label": "divider", title: "divider" },
      icon: <div className="w-[1pc] h-[14px] bg-[rgb(2,8,23)]" />,
      execute: () => {},
    }),
    [],
  );

  // ─────────────────────────────────────────────────────────────────────────
  // FIX: Nested <button> hydration error.
  //
  // @uiw/react-md-editor renders each toolbar command through the `toolbar`
  // render prop. Previously we wrapped <Button> in <TooltipTrigger> which
  // rendered its own <button> element, creating a <button>→<button> nesting.
  //
  // Fix: `asChild` on <TooltipTrigger> merges tooltip event handlers directly
  // onto the child <Button> instead of wrapping it in a second button element.
  // ─────────────────────────────────────────────────────────────────────────
  const memoizedComponents = useMemo(
    () => ({
      toolbar: (command, disabled, executeCommand) => {
        if (command.name === "divider" || command.keyCommand === "divider")
          return <span className="md-divider" aria-hidden />;
        const Icon = TOOLBAR_ICONS[command.name];
        // The library turns everything off in preview-only mode. Copy, reset
        // and theme don't need the text box, so they stay on and run directly.
        const standalone = ["copy", "reset", "theme-toggle"].includes(
          command.name,
        );
        return (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                {/* asChild → no extra <button> wrapper, tooltip props go here */}
                <Button
                  onClick={(evn) => {
                    evn.stopPropagation();
                    if (standalone) command.execute();
                    else executeCommand(command, command.groupName);
                  }}
                  aria-label={command.buttonProps?.["aria-label"]}
                  disabled={disabled && !standalone}
                  type="button"
                  variant="ghost"
                  className="p-2"
                >
                  {command.name === "live" ? (
                    <>
                      {/* Panes stack on phones and sit side by side from md up */}
                      <Rows2 className="md:hidden" />
                      <Columns2 className="hidden md:block" />
                    </>
                  ) : Icon ? (
                    <Icon />
                  ) : (
                    command.icon
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{command.buttonProps?.title}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      },
      preview: renderPreview,
    }),
    [],
  );

  const memoizedCommands = useMemo(
    () => [...getCommands().filter((c) => c.name !== "help"), resetCommand],
    [resetCommand],
  );

  const memoizedExtraCommands = useMemo(
    () => [
      copyCommand,
      divider,
      ...getExtraCommands().filter((c) => c.name !== "fullscreen"),
      themeToggleCommand,
    ],
    [copyCommand, divider, themeToggleCommand],
  );

  // Scroll sync lines up the same heading in both panes. The two sides have very
  // different heights (one image is three lines of source), so a plain ratio drifts.
  const shell = useRef(null);
  useEffect(() => {
    const root = shell.current;
    let driver = null;
    let timer;
    const onScroll = (e) => {
      const from = e.target;
      const input = root.querySelector(".w-md-editor-text-input"); // the textarea scrolls, not its wrapper
      const preview = root.querySelector(".w-md-editor-preview");
      if ((from !== input && from !== preview) || !input || !preview) return;
      if (driver && driver !== from) return;
      driver = from;
      clearTimeout(timer);
      timer = setTimeout(() => (driver = null), 150);
      const to = from === input ? preview : input;
      const points = headingPoints(input, preview);
      const [a, b] = from === input ? [0, 1] : [1, 0];
      let i = 0;
      while (i < points.length - 2 && points[i + 1][a] <= from.scrollTop) i++;
      const [start, end] = [points[i], points[i + 1]];
      const part = (from.scrollTop - start[a]) / Math.max(end[a] - start[a], 1);
      to.scrollTop =
        start[b] + Math.min(Math.max(part, 0), 1) * (end[b] - start[b]);
    };
    root.addEventListener("scroll", onScroll, true);
    return () => root.removeEventListener("scroll", onScroll, true);
  }, []);

  // In preview only the last few buttons work. On phones the toolbar scrolls,
  // so bring them into view. The library keeps the mode in a class name.
  useEffect(() => {
    let wasPreview = false;
    const observer = new MutationObserver(() => {
      const isPreview = Boolean(
        shell.current.querySelector(".w-md-editor-show-preview"),
      );
      if (isPreview && !wasPreview && window.innerWidth < 768) {
        const bar = shell.current.querySelector(".w-md-editor-toolbar");
        const first = bar.querySelector('[aria-label="Reset editor content"]');
        bar.scrollBy({
          left:
            first.getBoundingClientRect().left -
            bar.getBoundingClientRect().left -
            12,
          behavior: "smooth",
        });
      }
      wasPreview = isPreview;
    });
    observer.observe(shell.current, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={shell} className="flex h-full min-h-[20rem] flex-col">
      <PreviewText.Provider value={previewText}>
        <MDEditor
          className="MDEditor"
          value={value}
          onChange={setValue}
          textareaProps={{ placeholder: "Please enter Markdown text…" }}
          preview={previewMode}
          commands={memoizedCommands}
          extraCommands={memoizedExtraCommands}
          components={memoizedComponents}
          visibleDragbar={false}
          highlightEnable={false}
          enableScroll={false}
        />
      </PreviewText.Provider>

      <div className="flex items-center justify-center gap-2 mt-3">
        {!me || (me.username && !user) ? (
          <Button
            type="button"
            className="mx-auto"
            variant="secondary"
            disabled
          >
            {profileFailed ? "Reload to generate README" : <Spinner />}
          </Button>
        ) : user?.profiles?.github ? (
          <Button
            onClick={() => {
              setValue(generateGitHubReadme(user));
              if (previewMode === "edit") setPreviewMode("preview");
            }}
            type="button"
            aria-label="Generate GitHub README"
            className="mx-auto"
            variant="secondary"
          >
            Generate GitHub README
            <WandSparkles size={15} className="ml-2" />
          </Button>
        ) : user?.username ? (
          <Button
            onClick={() => router.push(`/users/${user.username}/edit`)}
            type="button"
            aria-label="Add GitHub Username to generate README"
            className="mx-auto"
            variant="secondary"
          >
            Add GitHub Username
            <Send size={15} className="ml-2" />
          </Button>
        ) : (
          <Button
            onClick={() => router.push("/sign-in")}
            type="button"
            aria-label="Sign in to generate GitHub README"
            className="mx-auto"
            variant="secondary"
          >
            Sign in to Generate README
            <Send size={15} className="ml-2" />
          </Button>
        )}
      </div>
    </div>
  );
}
