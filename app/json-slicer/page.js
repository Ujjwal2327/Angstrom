import JsonSlicer from "@/components/JsonSlicer";

import ToolShell from "@/components/ToolHeader";

export function generateMetadata() {
  return {
    title: "JSON Slicer | Angstrom",
    alternates: { canonical: "/json-slicer" },
    description:
      "Effortlessly extract and refine JSON data. Select fields, apply filters, and generate clean, structured JSON output.",
  };
}

export default async function JsonSlicerPage() {
  return (
    <ToolShell title="JSON Slicer" text="Pick the fields you need and copy only those.">
      <JsonSlicer />
    </ToolShell>
  );
}
