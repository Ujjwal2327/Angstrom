"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import ResumeSheet from "./ResumeSheet";

export default function PublicResume({ data, username }) {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/users/${username}`} className="text-bronze-text underline underline-offset-4">
          View portfolio
        </Link>
        {/* The print dialog can save as PDF; resume.css prints only the pages. */}
        <Button type="button" size="sm" onClick={() => window.print()}>
          <Download /> Save as PDF
        </Button>
      </div>
      <div>
        <ResumeSheet data={data} fitWidth />
      </div>
    </div>
  );
}
