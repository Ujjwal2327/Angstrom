export default function SectionShell({ id, title, note, children }) {
  return (
    <section id={id} className="mx-auto max-w-[1200px] scroll-mt-36 px-5 pt-28 sm:pt-36">
      <div className="mb-14 text-center">
        <span className="diamond" />
        <h2 className="mt-5 text-4xl sm:text-6xl">{title}</h2>
        {note && <p className="mt-4 text-lg text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}
