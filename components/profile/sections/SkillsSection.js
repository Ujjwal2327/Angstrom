// components/profile/sections/SkillsSection.js
import { skillLabel } from "@/lib/skillLabel";
import BrandIcon from "@/components/BrandIcon";
import SectionShell from "@/components/profile/SectionShell";

import { skills as known } from "@/constants";

// Six large tiles fill one row on desktop, two on tablet and three on phones.
const LARGE = 6;

function Tiles({ items, large }) {
  // On desktop, split small tiles into even rows (9 becomes 5 + 4, not 8 + 1).
  const perRow = large ? 0 : Math.ceil(items.length / Math.ceil(items.length / 8));
  return (
    <ul
      className={`mx-auto flex flex-wrap justify-center ${perRow ? "lg:max-w-[var(--row)]" : ""}`}
      style={perRow ? { "--row": `${perRow * 145}px` } : undefined}
    >
      {items.map((skill, i) => {
        const big = i < large;
        return (
          <li key={skill} className={`-ml-px -mt-px flex flex-col items-center justify-center gap-3 border border-border ${big ? "h-40 w-1/2 sm:w-1/3 lg:w-1/6" : "h-28 w-1/3 sm:w-1/6 lg:w-[145px]"}`}>
            <BrandIcon name={skill} src={known[skill]?.icon} className={big ? "size-12" : "size-8"} />
            <span className="max-w-full truncate px-2 text-sm">{skillLabel(skill)}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function SkillsSection({ id, index, skills }) {
  const isTool = (skill) => known[skill]?.category === "tools";
  const stack = skills.filter((s) => !isTool(s));
  const tools = skills.filter(isTool);

  return (
    <SectionShell id={id} index={index} title="Stack" note="What I work with.">
      {/* Separate grids so the large and small tiles never share a row */}
      <Tiles items={stack.slice(0, LARGE)} large={LARGE} />
      <Tiles items={stack.slice(LARGE)} large={0} />
      {tools.length > 0 && (
        <>
          <h3 className="mb-4 mt-10 text-center text-2xl">Tools</h3>
          <Tiles items={tools} large={0} />
        </>
      )}
    </SectionShell>
  );
}
