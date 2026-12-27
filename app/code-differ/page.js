import CodeDiffer from "@/components/CodeDiffer";

import ToolShell from "@/components/ToolHeader";

export function generateMetadata() {
  return {
    title: `Code Differ | Angstrom`,
    alternates: { canonical: "/code-differ" },
    description: `Easily compare and highlight differences between two code blocks. Perfect for code reviews, debugging, and tracking changes across versions.`,
  };
}

export default function CodeDifferPage() {
  return (
    <ToolShell fit title="Code Differ" text="Compare two versions side by side.">
      <CodeDiffer />
    </ToolShell>
  );
}
