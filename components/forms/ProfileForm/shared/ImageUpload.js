"use client";
import Spinner from "@/components/ui/Spinner";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

// Shrinks the picture in the browser, then stores it in our own database.
export default function ImageUpload({ maxWidth, onUpload, children }) {
  const [busy, setBusy] = useState(false);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, maxWidth / bitmap.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((done) => canvas.toBlob(done, "image/webp", 0.82));
      const res = await fetch("/api/image", { method: "POST", body: blob });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onUpload(data.url);
      toast.success("Image uploaded. Save to keep it.");
    } catch (error) {
      toast.error(error.message || "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button asChild size="sm" variant="secondary">
      <label>
        {busy ? <Spinner /> : children}
        <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={pick} />
      </label>
    </Button>
  );
}
