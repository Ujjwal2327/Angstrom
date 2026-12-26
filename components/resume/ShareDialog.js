"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clipboard, Globe, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { resumeRequest } from "@/lib/resume/client";

function Option({ label, hint, checked, disabled, onChange }) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-sm text-muted-foreground">{hint}</span>
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}

export default function ShareDialog({ resume, compact }) {
  const router = useRouter();
  const [share, setShare] = useState({ shareId: resume.shareId, onPortfolio: resume.onPortfolio });
  const [busy, setBusy] = useState(false);
  // Choosing another resume for the portfolio changes this one too.
  useEffect(() => {
    setShare({ shareId: resume.shareId, onPortfolio: resume.onPortfolio });
  }, [resume.shareId, resume.onPortfolio]);

  const isPublic = Boolean(share.shareId);
  const url = isPublic && typeof window !== "undefined" ? `${window.location.origin}/r/${share.shareId}` : "";

  const update = async (next) => {
    setBusy(true);
    try {
      setShare(await resumeRequest(`/${resume.id}`, "PATCH", next));
      router.refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied.");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it.");
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" size={compact ? "icon" : "sm"} variant="ghost" aria-label={`Share ${resume.name}`}>
          {isPublic ? <Globe /> : <Share2 />}
          {!compact && "Share"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share this resume</DialogTitle>
          <DialogDescription>
            Anyone with a public link can see everything on the resume, including your email and phone number.
            They see the last saved version.
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-5">
          <Option
            label="Public link"
            hint="Turning it off breaks the link for good."
            checked={isPublic}
            disabled={busy}
            onChange={(on) => update({ isPublic: on, onPortfolio: false })}
          />
          <Option
            label="Show on my portfolio"
            hint="Adds a Resume button. Only one resume can be shown."
            checked={share.onPortfolio}
            disabled={busy}
            onChange={(on) => update({ isPublic: on || isPublic, onPortfolio: on })}
          />
          {isPublic && (
            <div className="flex items-center gap-2">
              <Input readOnly value={url} aria-label="Public link" onFocus={(e) => e.target.select()} className="min-w-0 flex-1 text-sm" />
              <Button type="button" size="sm" variant="outline" onClick={copy}>
                <Clipboard /> Copy
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
