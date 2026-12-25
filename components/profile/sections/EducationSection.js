// components/profile/sections/EducationSection.js
import SectionShell from "@/components/profile/SectionShell";

export default function EducationSection({ id, index, education, noBorder }) {
  return (
    <SectionShell
      id={id}
      index={index}
      title="Education"
    >
      <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
        {education.map((item) => (
          <div
            key={item.id}
            className="flex min-w-0 flex-col gap-3 border-t border-border pt-7"
          >
            <div className="min-w-0 flex-1">
              {/* Degree + specialization */}
              <h3 className="font-bold text-[clamp(1rem,1.8vw,1.3rem)] leading-snug break-words">
                {item.degree}
                {item.specialization && (
                  <span className="text-muted-foreground font-normal text-base">
                    {" "}
                    · {item.specialization}
                  </span>
                )}
              </h3>

              {/* Institution + score */}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-sm text-muted-foreground break-words">
                  {item.institution}
                </span>
                {item.score && (
                  <span className="text-xs text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded-sm">
                    {item.score}
                  </span>
                )}
              </div>
            </div>

            {/* Date range */}
            <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0 tabular-nums">
              {item.start} — {item.end || "Present"}
            </span>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}
