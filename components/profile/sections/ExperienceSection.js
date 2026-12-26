// components/profile/sections/ExperienceSection.js
//
// Timeline layout. Each entry is one grid row with three parts:
//   date column | rail column (line + dot) | content
// Below `sm` the date column disappears and the date moves above the title.
//
// BUGFIX: the old version drew one absolutely-positioned rail at a fixed
// left offset *through* the right-aligned date column, and centered each dot
// vertically on its row, so the dot landed on top of the end date ("Oct
// 2025") and drifted further from the title the longer the description was.
// Now the rail is its own grid column, so it can never overlap the dates,
// and the dot sits at a fixed distance from the top of the row, level with
// the title, whatever the description length.
//
// --dot is that distance: where the title's centre line falls. It is larger
// below `sm` because the date line sits above the title there.
import SectionShell from "@/components/profile/SectionShell";
import { ExternalLink } from "lucide-react";

export default function ExperienceSection({ id, index, experience, noBorder }) {
  const last = experience.length - 1;

  return (
    <SectionShell
      id={id}
      index={index}
      title="Experience"
      note="Where I have worked."
    >
      <ol className="mx-auto max-w-3xl min-w-0">
        {experience.map((item, i) => {
          const isPresent = !item.end || item.end === "Present";
          const endLabel = isPresent ? "Present" : item.end;

          // The line starts at the first dot and stops at the last one, so
          // it never trails off above or below the list.
          let railClass = "inset-y-0";
          if (experience.length === 1) railClass = "hidden";
          else if (i === 0) railClass = "top-[var(--dot)] bottom-0";
          else if (i === last) railClass = "top-0 h-[var(--dot)]";

          return (
            <li
              key={item.id}
              className="group grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)] sm:grid-cols-[8.5rem_2.5rem_minmax(0,1fr)] [--dot:4rem] sm:[--dot:2.7rem]"
            >
              {/* Dates (sm and up) */}
              <div className="row-start-1 col-start-1 hidden sm:block pt-[2.1rem] text-right text-xs leading-5 tabular-nums">
                <span className="block text-foreground/80">{item.start}</span>
                <span
                  className={`block ${
                    isPresent ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {`→ ${endLabel}`}
                </span>
              </div>

              {/* Rail: its own column, so it cannot touch the dates */}
              <div className="row-start-1 col-start-1 sm:col-start-2 relative">
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 w-px -translate-x-1/2 bg-border ${railClass}`}
                />
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-[var(--dot)] z-10 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border bg-background transition-colors duration-200 group-hover:border-primary group-hover:bg-primary/30 ${
                    isPresent ? "border-bronze bg-bronze" : "border-bronze"
                  }`}
                >
                </span>
              </div>

              {/* Role, company, description */}
              <div className="row-start-1 col-start-2 sm:col-start-3 min-w-0 py-8 pl-2 sm:pl-0">
                <p className="sm:hidden mb-1.5 text-xs leading-4 tabular-nums text-muted-foreground">
                  {item.start}
                  <span className="mx-1.5 opacity-60">→</span>
                  <span className={isPresent ? "text-primary" : ""}>
                    {endLabel}
                  </span>
                </p>

                <h3 className="font-bold tracking-tight text-[clamp(1.05rem,1.9vw,1.5rem)] leading-tight break-words">
                  {item.position}
                  {item.company && (
                    <span className="text-muted-foreground font-normal">
                      {" "}
                      ·{" "}
                      {item.company_url ? (
                        <a
                          href={item.company_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline decoration-bronze/50 underline-offset-4 transition-colors hover:text-foreground"
                        >
                          {item.company}
                          <ExternalLink aria-hidden className="ml-1.5 inline size-[0.7em] align-baseline" />
                        </a>
                      ) : (
                        item.company
                      )}
                    </span>
                  )}
                </h3>

                {item.about && (
                  <p className="mt-2.5 max-w-2xl text-sm text-muted-foreground leading-relaxed break-words whitespace-pre-line">
                    {item.about}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </SectionShell>
  );
}
