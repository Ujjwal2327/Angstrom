"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { resumeHref, resumeRequest } from "@/lib/resume/client";
import TailorDialog from "./TailorDialog";
import ShareDialog from "./ShareDialog";

const day = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default function ResumeList({ resumes, portfolio }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const createFromPortfolio = () =>
    run(async () => {
      const { resume } = await resumeRequest("", "POST", { name: "New resume" });
      router.push(resumeHref(resume.id));
    });

  const duplicate = (r) =>
    run(async () => {
      await resumeRequest("", "POST", {
        name: `${r.name.slice(0, 73)} (copy)`,
        data: r.data,
        jobDescription: r.jobDescription || undefined,
      });
      toast.success("Resume duplicated.");
      router.refresh();
    });

  const remove = () =>
    run(async () => {
      await resumeRequest(`/${deleting.id}`, "DELETE");
      setDeleting(null);
      toast.success("Resume deleted.");
      router.refresh();
    });

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <TailorDialog resumes={resumes} portfolio={portfolio} />
        <Button type="button" variant="secondary" onClick={createFromPortfolio} disabled={busy}>
          <Plus /> New from portfolio
        </Button>
      </div>

      <ul className="mt-8 divide-y divide-border border-y border-border">
        {resumes.map((r) => (
          <li key={r.id} className="flex items-center gap-2 py-4">
            <Link href={resumeHref(r.id)} className="min-w-0 flex-1">
              <span className="block truncate font-display text-xl font-bold">{r.name}</span>
              <span className="block truncate text-sm text-muted-foreground">
                {r.onPortfolio ? "On portfolio, " : r.shareId ? "Public, " : ""}
                Edited {day(r.updatedAt)}
                {r.data.header.headline && `, ${r.data.header.headline}`}
              </span>
            </Link>
            <ShareDialog resume={r} compact />
            <Button type="button" size="icon" variant="ghost" onClick={() => duplicate(r)} disabled={busy} aria-label={`Duplicate ${r.name}`}>
              <Copy />
            </Button>
            <Button type="button" size="icon" variant="ghost" onClick={() => setDeleting(r)} disabled={busy || resumes.length === 1} aria-label={`Delete ${r.name}`}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      {resumes.length === 1 && (
        <p className="mt-3 text-sm text-muted-foreground">
          You always have at least one resume, so your only one can’t be deleted. Add another to delete this one.
        </p>
      )}

      <Dialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{deleting?.name}”?</DialogTitle>
            <DialogDescription>This can’t be undone.{" "}
              {deleting?.onPortfolio
                ? "It will also be removed from your portfolio, and its public link will stop working."
                : deleting?.shareId
                  ? "Its public link will stop working."
                  : "Your portfolio is not affected."}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button type="button" variant="destructive" onClick={remove} disabled={busy}>Delete resume</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
