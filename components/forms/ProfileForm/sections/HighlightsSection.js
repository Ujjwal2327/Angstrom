import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useFieldArray } from "react-hook-form";

const inputs = [
  ["label", "Label", "text-sm text-bronze-text"],
  ["figure", "Figure", "font-display text-4xl font-bold h-14"],
  ["title", "Title", "text-lg"],
];

// Shown in blank fields so it is clear what goes where.
const examples = [
  { label: "e.g. Competitive programming", figure: "e.g. 1800+", title: "e.g. LeetCode rating (required)", description: "e.g. Top 5% worldwide, with 600+ problems solved." },
  { label: "e.g. Hackathons", figure: "e.g. 1st", title: "e.g. Smart India Hackathon (required)", description: "e.g. Led a team of six to build a crop disease detector." },
  { label: "e.g. Open source", figure: "e.g. 25", title: "e.g. Merged pull requests (required)", description: "e.g. Fixes and features across three React libraries." },
];

export default function HighlightsSection({ control }) {
  const { fields, append, remove, move } = useFieldArray({ control, name: "highlights" });
  const field = (name, render) => (
    <FormField control={control} name={name} render={({ field }) => (
      <FormItem><FormControl>{render(field)}</FormControl><FormMessage /></FormItem>
    )} />
  );

  return (
    <div>
      <div className="grid gap-x-8 gap-y-10 md:grid-cols-3">
        {fields.map((item, i) => (
          <div key={item.id} className="space-y-2">
            {inputs.map(([key, name, cls]) => (
              <div key={key}>
                {field(`highlights.${i}.${key}`, (f) => <Input {...f} placeholder={examples[i % 3][key]} aria-label={name} className={cls} />)}
              </div>
            ))}
            {field(`highlights.${i}.description`, (f) => <Textarea {...f} placeholder={examples[i % 3].description} aria-label="Description" className="resize-none" />)}
            <div className="flex gap-2">
              {i > 0 && <Button type="button" size="sm" variant="ghost" onClick={() => move(i, i - 1)}>Move earlier</Button>}
              <Button type="button" size="sm" variant="ghost" onClick={() => remove(i)}>Remove</Button>
            </div>
          </div>
        ))}
      </div>
      <Button type="button" variant="secondary" className="mt-6" onClick={() => append({ label: "", figure: "", title: "", description: "" })}>
        Add highlight
      </Button>
    </div>
  );
}
