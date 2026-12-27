import MarkdownEditor from "@/components/MarkdownEditor/MarkdownEditorLoader";

import ToolShell from "@/components/ToolHeader";

export function generateMetadata() {
  return {
    title: `Markdown Editor | Angstrom`,
    alternates: { canonical: "/markdown-editor" },
    description: `Enhance your GitHub profile with Angstrom's Markdown Editor. Live preview and one-click README generation.`,
  };
}

export default function MarkdownEditorPage() {
  return (
    <ToolShell fit title="Markdown Editor" text="Write with a live preview, or generate your GitHub README.">
      <MarkdownEditor />
    </ToolShell>
  );
}
