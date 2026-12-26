"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Clipboard, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { generateTailorPrompt, resumeFromAi, withPortfolio } from "@/lib/resume/ai";
import { resumeRequest } from "@/lib/resume/client";
import Tip from "./Tip";

export default function TailorDialog({ resumes, portfolio, length, disabled, onApply, size }) {
  const [fit, setFit] = useState(false);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [baseId, setBaseId] = useState("");
  const [job, setJob] = useState("");
  const [pasted, setPasted] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // "Default" is the master copy unless the person picks another one.
  const base = resumes.find((r) => r.id === baseId) || resumes.find((r) => r.name === "Default") || resumes[0];
  if (!base) return null;
  const source = fit ? withPortfolio(base.data, portfolio) : base.data;
  const prompt = generateTailorPrompt(source, job, { fit, length });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success("Prompt copied. Paste it into any AI.");
    } catch {
      toast.error("Couldn't copy. Select the text in the box and copy it.");
    }
  };

  const create = async () => {
    const result = resumeFromAi(pasted, source);
    if (!result) {
      setError("No resume found in that text. Paste the AI's whole reply, including the code block.");
      return;
    }
    // Inside the editor, the reply changes the open resume instead of adding one.
    if (onApply) {
      onApply(result.data, job.slice(0, 20000));
      setPasted("");
      setOpen(false);
      return;
    }
    setBusy(true);
    try {
      const { resume } = await resumeRequest("", "POST", { ...result, jobDescription: job.slice(0, 20000) });
      router.push(`/resume/${resume.id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tip text={disabled && "Save your changes first"}>
        <DialogTrigger asChild>
          <Button type="button" size={size} variant={size ? "secondary" : "default"} disabled={disabled}>
            <Sparkles /> Tailor with AI
          </Button>
        </DialogTrigger>
      </Tip>
      <DialogContent className="max-w-2xl sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tailor a resume</DialogTitle>
          <DialogDescription>
            {onApply
              ? "This updates the resume you have open. Nothing is saved until you click Save."
              : "This creates a new version. The one you start from stays as it is."}
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {[[false, "Match a job"], [true, "Fit to one page"]].map(([value, label]) => (
                <Button key={label} type="button" size="sm" variant={fit === value ? "default" : "outline"} aria-pressed={fit === value} onClick={() => setFit(value)}>
                  {label}
                </Button>
              ))}
            </div>
            {fit && <p className="text-sm text-muted-foreground">Trims a long resume, or fills a thin one using your portfolio.</p>}
          </div>

          <label className={`space-y-2 text-sm font-medium ${resumes.length > 1 ? "block" : "hidden"}`}>
            Start from
            <select
              value={base.id}
              onChange={(e) => setBaseId(e.target.value)}
              className="block h-10 w-full rounded-lg border border-input bg-card px-3 font-normal"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-2 text-sm font-medium">
            1. Paste the job description (optional)
            <Textarea value={job} onChange={(e) => setJob(e.target.value)} className="h-28 resize-none font-normal" placeholder="Job title, company and requirements" />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">2. Copy the prompt into any AI</span>
              <Button type="button" size="sm" variant="outline" onClick={copy}>
                <Clipboard /> Copy prompt
              </Button>
            </div>
            <Textarea readOnly value={prompt} aria-label="AI prompt" onFocus={(e) => e.target.select()} className="h-28 resize-none font-mono text-xs" />
          </div>

          <label className="block space-y-2 text-sm font-medium">
            3. Paste the AI’s reply
            <Textarea
              value={pasted}
              onChange={(e) => {
                setPasted(e.target.value);
                setError("");
              }}
              className="h-28 resize-none font-mono text-xs font-normal"
              placeholder="The full reply, including the json code block"
            />
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          <Button type="button" className="w-full" onClick={create} disabled={busy || !pasted.trim()}>
            {onApply ? "Apply to this resume" : busy ? "Creating resume" : fit ? "Create one-page resume" : "Create tailored resume"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
