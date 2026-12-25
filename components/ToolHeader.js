// Tool pages have no visible heading, so the tool gets the whole window.
export default function ToolShell({ title, fit, children }) {
  return (
    <div className={fit ? "tool-shell tool-shell-fit" : "tool-shell"}>
      <h1 className="sr-only">{title}</h1>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}
