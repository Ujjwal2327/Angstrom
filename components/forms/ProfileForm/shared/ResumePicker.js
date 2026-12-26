"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ShareDialog from "@/components/resume/ShareDialog";
import { resumeHref, resumeRequest } from "@/lib/resume/client";

const day = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// Which saved resume the portfolio's Resume button opens. Saved as soon as it
// is picked, separately from the portfolio form around it.
export default function ResumePicker({ resumes }) {
  const router = useRouter();
  const [picked, setPicked] = useState(null); // shown while the choice is saving
  const [saving, setSaving] = useState(false);
  const [refreshing, startTransition] = useTransition();

  if (!resumes) {
    return <p className="text-sm text-muted-foreground">Couldn’t load your resumes. Reload the page to try again.</p>;
  }
  if (!resumes.length) {
    return (
      <p className="text-sm text-muted-foreground">
        You have no resumes yet.{" "}
        <Link href="/resume" target="_blank" className="text-bronze-text underline underline-offset-4">Create one</Link>, then reload this page.
      </p>
    );
  }

  const current = resumes.find((r) => r.onPortfolio && r.shareId);
  const selected = picked ?? current?.id ?? "";

  const choose = async (id) => {
    setPicked(id);
    setSaving(true);
    try {
      // "None" takes the current one off the portfolio; its public link stays.
      await resumeRequest(`/${id || current.id}`, "PATCH", { isPublic: true, onPortfolio: Boolean(id) });
      toast.success(id ? "Resume added to your portfolio." : "Resume removed from your portfolio.");
      startTransition(() => {
        router.refresh();
        setPicked(null);
      });
    } catch (error) {
      setPicked(null);
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const radio = (id) => (
    <input
      type="radio"
      name="portfolio-resume"
      checked={selected === id}
      disabled={saving || refreshing}
      onChange={() => choose(id)}
      className="size-4 shrink-0 accent-bronze"
    />
  );

  return (
    <>
      <ul className="divide-y divide-border border-y border-border">
        {resumes.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-4">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
              {radio(r.id)}
              <span className="min-w-0">
                <span className="block truncate font-medium">{r.name}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {r.onPortfolio ? "On portfolio, " : r.shareId ? "Public, " : ""}
                  Edited {day(r.updatedAt)}
                  {r.headline && `, ${r.headline}`}
                </span>
              </span>
            </label>
            {/* A new tab, so unsaved portfolio changes are not lost. */}
            <Link href={resumeHref(r.id)} target="_blank" aria-label={`Edit ${r.name}`} className="text-sm text-bronze-text underline underline-offset-4">
              Edit
            </Link>
            <ShareDialog resume={r} compact />
          </li>
        ))}
        <li className="py-4">
          <label className="flex cursor-pointer items-center gap-3">
            {radio("")}
            <span className="font-medium">Don’t show a resume</span>
          </label>
        </li>
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">
        <Link href="/resume" target="_blank" className="text-bronze-text underline underline-offset-4">Manage all resumes</Link>
      </p>
    </>
  );
}
