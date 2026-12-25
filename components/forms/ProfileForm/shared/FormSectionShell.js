export default function FormSectionShell({ title, description, children }) {
  return (
    <section id={title.replace(/ /g, "-")} className="scroll-mt-36 border-b border-border py-14 last:border-b-0">
      <h2 className="text-3xl first-letter:uppercase sm:text-4xl">{title}</h2>
      {description && <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">{description}</p>}
      <div className="mt-8">{children}</div>
    </section>
  );
}
