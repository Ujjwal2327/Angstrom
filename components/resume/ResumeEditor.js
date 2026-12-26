"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { arrayMove } from "@dnd-kit/sortable";
import SortableList from "@/components/forms/ProfileForm/shared/SortableList";
import DragHandle, { useSortableItem } from "@/components/forms/ProfileForm/shared/DragHandle";
import TailorDialog from "./TailorDialog";
import ShareDialog from "./ShareDialog";
import { ChevronDown, Download, FileText, Plus, RotateCcw, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ToolShell from "@/components/ToolHeader";
import { siteOf } from "@/lib/resume/sites";
import { ICONS } from "./icons";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { resumeRequest } from "@/lib/resume/client";
import ResumeSheet from "./ResumeSheet";
import Tip from "./Tip";

const PROFILES = { add: "Add profile", fields: [["text", "Text shown"], ["url", "Link"]] };
const LISTS = {
  skills: { title: "Skills", add: "Add skill group", fields: [["label", "Group"], ["items", "Skills, comma separated", "area"]] },
  experience: {
    title: "Experience",
    add: "Add role",
    fields: [["position", "Position"], ["company", "Company"], ["url", "Company link"], ["start", "Start"], ["end", "End"], ["tech", "Tech, comma separated"], ["location", "Location"], ["bullets", "Bullets, one per line. **word** makes it bold", "area"]],
  },
  projects: {
    title: "Projects",
    add: "Add project",
    toggle: ["keep", "Always keep when tailoring with AI"],
    fields: [["name", "Name"], ["tech", "Tech, comma separated. One line is shown, so put key ones first", "area"], ["url", "Live link"], ["code", "Code link"], ["bullets", "Bullets, one per line. **word** makes it bold", "area"]],
  },
  education: {
    title: "Education",
    add: "Add education",
    fields: [["institution", "Institution"], ["degree", "Degree"], ["specialization", "Specialization"], ["score", "Score"], ["start", "Start"], ["end", "End"]],
  },
};
const HEADER = [["name", "Name"], ["headline", "Headline"], ["email", "Email"], ["phone", "Phone"], ["location", "Location"]];
const TITLES = { achievements: "Achievements", ...Object.fromEntries(Object.entries(LISTS).map(([k, v]) => [k, v.title])) };

// What "Reset from portfolio" would change. Phone and location are not on the
// portfolio, and the gaps note is never printed, so neither counts.
const fromPortfolioPart = ({ gaps, header: { phone, location, ...header }, projects, ...rest }) =>
  JSON.stringify({ header, projects: projects.map(({ keep, ...p }) => p), ...rest });

function Field({ label, type, value, onChange }) {
  const Control = type === "area" ? Textarea : Input;
  return (
    <label className={`block space-y-1 text-xs text-muted-foreground ${type ? "sm:col-span-2" : ""}`}>
      {label}
      <Control value={value} onChange={(e) => onChange(e.target.value)} className="text-sm text-foreground" />
    </label>
  );
}

// A row that moves by its grip, like in Edit portfolio. Translate only, so tall
// cards are not stretched while dragging.
function Sortable({ id, children }) {
  const { attributes, listeners, setNodeRef, style } = useSortableItem(id);
  return (
    <div ref={setNodeRef} style={{ ...style, transform: style.transform?.replace(/ scale.*$/, "") }}>
      {children(<DragHandle attributes={attributes} listeners={listeners} />)}
    </div>
  );
}

function ConfirmDelete({ what, onConfirm, onClose }) {
  return (
    <Dialog open={Boolean(what)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {what}?</DialogTitle>
          <DialogDescription>It leaves this resume only. Your portfolio is not affected.</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="button" variant="destructive" onClick={() => { onConfirm(); onClose(); }}>Delete</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SiteIcon({ url }) {
  const Icon = ICONS[siteOf(url)];
  return Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null;
}

function Section({ title, children, open = false, actions }) {
  return (
    <div className="relative border-b border-border">
      <details open={open}>
        <summary className="cursor-pointer py-3 pr-24 font-display text-lg font-bold">{title}</summary>
        <div className="space-y-4 pb-5">{children}</div>
      </details>
      {actions && <div className="absolute right-0 top-1 flex">{actions}</div>}
    </div>
  );
}

function Entries({ items, config, onChange }) {
  const prefix = useId();
  const next = useRef(0);
  const newId = () => `${prefix}${next.current++}`;
  // Ids live beside the entries, so typing never remounts a row.
  const [ids, setIds] = useState(() => items.map(newId));
  if (ids.length !== items.length) setIds(items.map(newId));

  const [removing, setRemoving] = useState(null);
  const move = (from, to) => {
    setIds(arrayMove(ids, from, to));
    onChange(arrayMove(items, from, to));
  };

  return (
    <>
      <SortableList id={prefix} items={ids} onReorder={move}>
        {items.map((item, i) => (
          <Sortable key={ids[i] ?? i} id={ids[i] ?? i}>
            {(handle) => (
              <div className="rounded-lg border border-border bg-background p-3">
                {/* The first field is the card's title, with the actions beside it, as in Edit portfolio. */}
                <div className="mb-3 flex items-center gap-3">
                  {"url" in item && "text" in item && <SiteIcon url={item.url} />}
                  <Input
                    value={item[config.fields[0][0]]}
                    onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, [config.fields[0][0]]: e.target.value } : x)))}
                    placeholder={config.fields[0][1]}
                    aria-label={config.fields[0][1]}
                    className="min-w-0 flex-1 font-semibold"
                  />
                  <Button type="button" size="icon" variant="outline" className="size-8 shrink-0" aria-label="Remove entry" onClick={() => setRemoving(i)}>
                    <Trash2 />
                  </Button>
                  {handle}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {config.fields.slice(1).map(([field, label, type]) => (
                    <Field
                      key={field}
                      label={label}
                      type={type}
                      value={item[field]}
                      onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, [field]: v } : x)))}
                    />
                  ))}
                </div>
                {config.toggle && (
                  <label className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={Boolean(item[config.toggle[0]])}
                      onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, [config.toggle[0]]: e.target.checked } : x)))}
                    />
                    {config.toggle[1]}
                  </label>
                )}
              </div>
            )}
          </Sortable>
        ))}
      </SortableList>
      <ConfirmDelete
        what={removing !== null && "this entry"}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          setIds(ids.filter((_, j) => j !== removing));
          onChange(items.filter((_, j) => j !== removing));
        }}
      />
      <Button type="button" size="sm" variant="outline" onClick={() => onChange([...items, Object.fromEntries(config.fields.map(([f]) => [f, ""]))])}>
        <Plus /> {config.add}
      </Button>
    </>
  );
}

// Width of the editing side, as a percentage. null keeps the original layout.
function useSplit() {
  const grid = useRef(null);
  const [left, setLeft] = useState(null);
  const size = left ?? 55;
  const update = (value) => {
    const next = value === null ? null : Math.min(70, Math.max(30, value));
    setLeft(next);
    try {
      localStorage.setItem("resume-split", JSON.stringify(next));
    } catch {}
  };
  useEffect(() => {
    try {
      setLeft(JSON.parse(localStorage.getItem("resume-split")));
    } catch {}
  }, []);

  const handle = {
    role: "separator",
    tabIndex: 0,
    "aria-orientation": "vertical",
    "aria-label": "Resize editor and preview",
    "aria-valuemin": 30,
    "aria-valuemax": 70,
    "aria-valuenow": Math.round(size),
    onPointerDown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const box = grid.current.getBoundingClientRect();
      update(((e.clientX - box.left) / box.width) * 100);
    },
    onDoubleClick: () => update(null),
    onKeyDown: (e) => {
      const step = { ArrowLeft: -5, ArrowRight: 5 }[e.key];
      if (!step) return;
      e.preventDefault();
      update(size + step);
    },
  };
  const columns = `minmax(0,${size}fr) 16px minmax(0,${100 - size}fr)`;
  return { grid, handle, columns };
}

export default function ResumeEditor({ resume, portfolio }) {
  const router = useRouter();
  const split = useSplit();
  const [dismissing, setDismissing] = useState(false);
  const [name, setName] = useState(resume.name);
  const [data, setData] = useState(resume.data);
  const [saved, setSaved] = useState(() => JSON.stringify([resume.name, resume.data]));
  const [busy, setBusy] = useState(false);
  const [jobDescription, setJobDescription] = useState();
  const [discarding, setDiscarding] = useState(false);
  const [length, setLength] = useState({ pages: 1, full: 0 });
  const { pages } = length;
  const changed = JSON.stringify([name, data]) !== saved;

  useEffect(() => {
    if (!changed) return;
    const warn = (e) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [changed]);

  const matchesPortfolio = fromPortfolioPart(data) === fromPortfolioPart(portfolio);

  // Picks up portfolio edits made in another tab.
  useEffect(() => {
    addEventListener("focus", router.refresh);
    return () => removeEventListener("focus", router.refresh);
  }, [router]);

  const set = (key, value) => setData((d) => ({ ...d, [key]: value }));

  const save = async () => {
    setBusy(true);
    try {
      const snapshot = JSON.stringify([name, data]);
      await resumeRequest(`/${resume.id}`, "PUT", { name, data, jobDescription });
      setSaved(snapshot);
      toast.success("Resume saved.");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  // Only fills the editor, so nothing is lost until the person saves.
  const reset = async () => {
    setBusy(true);
    try {
      const fresh = await resumeRequest(`/${resume.id}`);
      setData(fresh.data);
      toast.success("Filled from your portfolio. Save to keep it, or discard to undo.");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const applyTailored = (tailored, job) => {
    setData(tailored);
    setJobDescription(job || undefined);
    toast.success("Applied. Save to keep it, or discard to undo.");
  };

  // Back to what was last saved.
  const discard = () => {
    const [savedName, savedData] = JSON.parse(saved);
    setName(savedName);
    setData(savedData);
    setJobDescription(undefined);
    setDiscarding(false);
  };

  const saveFile = (blob, extension) => {
    const url = URL.createObjectURL(blob);
    const file = `${data.header.name} - ${name}`.replace(/[\\/:*?"<>|]/g, "-");
    Object.assign(document.createElement("a"), { href: url, download: `${file}.${extension}` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // The server prints exactly what the preview shows.
  const downloadPdf = async () => {
    const toastId = toast.loading("Creating PDF");
    try {
      const { printHtml } = await import("@/lib/resume/printHtml");
      const response = await fetch("/api/resumes/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: await printHtml() }),
      });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error);
      saveFile(await response.blob(), "pdf");
      toast.dismiss(toastId);
    } catch (error) {
      toast.error(error.message || "Couldn't create the PDF. Please try again.", { id: toastId });
    }
  };

  const downloadDocx = async () => {
    try {
      const { resumeDocx } = await import("@/lib/resume/docx");
      saveFile(await resumeDocx(data), "docx");
    } catch {
      toast.error("Couldn't create the Word file. Please try again.");
    }
  };

  return (
    <ToolShell title="Edit resume">
    <div className="flex h-full flex-col">
      <div className="mb-2 flex flex-wrap items-center gap-2 print:hidden">
        <Link
          href="/resume"
          onClick={(e) => changed && !confirm("Leave without saving your changes?") && e.preventDefault()}
          className="text-bronze-text underline underline-offset-4"
        >
          All resumes
        </Link>
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label="Resume name" className="h-9 min-w-48 flex-1 text-sm" />
        <Tip text={matchesPortfolio ? "Already matches your portfolio" : "Reset from portfolio"}>
          <Button type="button" size="sm" variant="ghost" onClick={reset} disabled={busy || matchesPortfolio}>
            <RotateCcw /> Reset
          </Button>
        </Tip>
        <TailorDialog resumes={[{ id: resume.id, name, data }]} portfolio={portfolio} length={length} disabled={busy || changed} size="sm" onApply={applyTailored} />
        <ShareDialog resume={{ ...resume, name }} />
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button type="button" size="sm" variant="secondary">
              <Download /> Download <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="print:hidden">
            <DropdownMenuItem onSelect={downloadPdf} className="gap-2">
              <Download className="size-4" /> PDF
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={downloadDocx} className="gap-2">
              <FileText className="size-4" /> DOCX
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button type="button" size="sm" variant="ghost" onClick={() => setDiscarding(true)} disabled={busy || !changed}>
          Discard
        </Button>
        <Button type="button" size="sm" onClick={save} disabled={busy || !changed || !name.trim()}>
          Save
        </Button>
        <Dialog open={discarding} onOpenChange={setDiscarding}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Discard changes?</DialogTitle>
              <DialogDescription>This resume goes back to how you last saved it.</DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
              <Button type="button" variant="secondary" onClick={() => setDiscarding(false)}>Cancel</Button>
              <Button type="button" variant="destructive" onClick={discard}>Discard</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <p role="status" className="mb-2 text-right text-sm text-muted-foreground print:hidden">
        {pages === 1 ? `Fits on 1 page${length.full ? `, ${Math.min(100, Math.round(length.full * 100))}% full` : ""}` : `${pages} pages. Shorten bullets or remove entries to fit on 1.`}
      </p>

      <div ref={split.grid} style={{ "--cols": split.columns }} className="grid gap-2 lg:min-h-0 lg:flex-1 lg:grid-cols-[var(--cols)] lg:grid-rows-[minmax(0,1fr)]">
        <div className="min-w-0 lg:overflow-y-auto lg:pr-2 print:hidden">
          {data.gaps && (
            <div className="mb-4 rounded-lg bg-sand p-4 text-sm">
              <p className="font-medium">Check before you send (not printed)</p>
              <p className="whitespace-pre-line">{data.gaps}</p>
              <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={() => setDismissing(true)}>Dismiss</Button>
              <ConfirmDelete what={dismissing && "this note"} onClose={() => setDismissing(false)} onConfirm={() => set("gaps", "")} />
            </div>
          )}

          <Section title="Contact" open>
            <div className="grid gap-3 sm:grid-cols-2">
              {HEADER.map(([key, label, type]) => (
                <Field key={key} label={label} type={type} value={data.header[key]} onChange={(v) => set("header", { ...data.header, [key]: v })} />
              ))}
            </div>
          </Section>

          <Section title="Profiles">
            <Entries items={data.header.profiles} config={PROFILES} onChange={(v) => set("header", { ...data.header, profiles: v })} />
          </Section>

          <p className="pb-1 pt-6 text-sm text-muted-foreground">Drag the grips to change the order of sections and entries.</p>
          <SortableList
            id="resume-sections"
            items={data.sectionOrder}
            onReorder={(from, to) => set("sectionOrder", arrayMove(data.sectionOrder, from, to))}
          >
            {data.sectionOrder.map((id) => (
              <Sortable key={id} id={id}>
                {(handle) => (
                  <div className="bg-background">
                    <Section title={TITLES[id]} actions={handle}>
                      {LISTS[id] ? (
                        <Entries items={data[id]} config={LISTS[id]} onChange={(v) => set(id, v)} />
                      ) : (
                        <Textarea value={data.achievements} onChange={(e) => set("achievements", e.target.value)} aria-label="Achievements, one per line" placeholder="One per line" />
                      )}
                    </Section>
                  </div>
                )}
              </Sortable>
            ))}
          </SortableList>
        </div>

        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div {...split.handle} className="group hidden cursor-col-resize touch-none self-stretch justify-center lg:flex print:hidden">
                <span className="w-1 rounded-full bg-border group-hover:bg-primary group-focus-visible:bg-primary" />
              </div>
            </TooltipTrigger>
            <TooltipPrimitive.Portal>
              <TooltipContent side="right">Drag to resize. Double-click to reset.</TooltipContent>
            </TooltipPrimitive.Portal>
          </Tooltip>
        </TooltipProvider>

        <div className="resume-preview min-w-0 lg:overflow-y-auto">
          <ResumeSheet data={data} onPages={(pages, full) => setLength({ pages, full })} />
        </div>
      </div>
    </div>
    </ToolShell>
  );
}
