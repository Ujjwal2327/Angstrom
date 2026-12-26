"use client";
import Spinner from "@/components/ui/Spinner";
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import ImageUpload from "./ImageUpload";

export default function ProjectImage({ index, previews }) {
  const { setValue } = useFormContext();
  const [image, live, code] = useWatch({
    name: ["image", "live_url", "code_url"].map((k) => `projects.${index}.${k}`),
  });
  const name = `projects.${index}.image`;
  const set = (url) => setValue(name, url, { shouldDirty: true });
  // Saved links already have previews. For new ones, ask the server.
  const key = `${code}|${live}`;
  const saved = previews?.[key];
  const [draft, setDraft] = useState({ key: "", urls: [], busy: false });

  useEffect(() => {
    const isUrl = (u) => /^https?:\/\/[^\s/]+\.[a-z]{2,}/i.test(u ?? "");
    if (image || saved || !(isUrl(live) || isUrl(code))) return;
    const request = new AbortController();
    // Wait for typing to stop, so half-typed links are not opened.
    const timer = setTimeout(async () => {
      setDraft({ key, urls: [], busy: true });
      try {
        const res = await fetch("/api/project-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ live_url: live || code, code_url: code }),
          signal: request.signal,
        });
        const data = res.ok ? await res.json() : { urls: [] };
        setDraft({ key, urls: data.urls, busy: false });
      } catch {
        if (!request.signal.aborted) setDraft({ key, urls: [], busy: false });
      }
    }, 1500);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [key, image, Boolean(saved)]);

  const current = draft.key === key ? draft : null;
  const urls = [image, ...(saved ?? current?.urls ?? [])].filter(Boolean);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => setAttempt(0), [urls.join()]);
  const src = urls[attempt];

  return (
    <div className="flex flex-col gap-3 sm:w-72">
      <div className="flex aspect-video items-center justify-center overflow-hidden border border-border bg-muted text-center text-sm text-muted-foreground">
        {src ? (
          <img src={src} alt="Project preview" referrerPolicy="no-referrer" onError={() => setAttempt((a) => a + 1)} className="size-full object-cover object-top" />
        ) : (
          <span className="px-4">
            {current?.busy ? (
              <Spinner className="text-2xl" />
            ) : current
                ? "No automatic preview found. Upload your own."
                : "Add a GitHub or live link to see the preview"}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <ImageUpload maxWidth={1280} onUpload={set}>Upload preview</ImageUpload>
        {image && <Button type="button" size="sm" variant="ghost" onClick={() => set("")}>Use automatic</Button>}
      </div>
    </div>
  );
}
