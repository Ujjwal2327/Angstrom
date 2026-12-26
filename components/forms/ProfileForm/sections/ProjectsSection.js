// components/forms/ProfileForm/sections/ProjectsSection.js

import { useState } from "react";
import { Plus } from "lucide-react";
import { skillLabel } from "@/lib/skillLabel";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import BrandIcon from "@/components/BrandIcon";
import ProjectImage from "../shared/ProjectImage";
import { arrayMove } from "@dnd-kit/sortable";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DeleteDialog } from "../shared/DeleteDialog";
import SortableList from "../shared/SortableList";
import DragHandle, { useSortableItem } from "../shared/DragHandle";
import {
  fieldInputClass,
  fieldTextareaClass,
  fieldCardClass,
} from "../shared/formFieldStyles";

// Purely a nudge via <datalist> — the field underneath is free text, so
// nothing forces these specific labels. See the doc comment on
// ProjectsSection (below) for why "Personal" isn't one of them.
const CATEGORY_SUGGESTIONS = ["Client Work", "Independent"];

function ProjectRow({ item, index, control, remove, skills, previews }) {
  const { attributes, listeners, setNodeRef, style } = useSortableItem(item.id);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col gap-4 mb-3 ${fieldCardClass}`}
    >
      <div className="flex justify-between items-start gap-6">
        <FormField
          control={control}
          name={`projects.${index}.name`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormControl>
                <Input
                  {...field}
                  placeholder="Project Name *"
                  className={`${fieldInputClass} text-[17px] font-semibold`}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex items-center gap-3 flex-shrink-0 pt-1.5">
          <DeleteDialog
            category="Project"
            deleteHandler={() => remove(index)}
          />
          <DragHandle attributes={attributes} listeners={listeners} />
        </div>
      </div>
      <div className="flex flex-col sm:flex-row gap-4">
        <FormField
          control={control}
          name={`projects.${index}.code_url`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormControl>
                <Input
                  {...field}
                  placeholder="GitHub link (leave empty if private)"
                  className={fieldInputClass}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`projects.${index}.live_url`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormControl>
                <Input
                  {...field}
                  placeholder="Live Link"
                  className={fieldInputClass}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`projects.${index}.category`}
          render={({ field }) => (
            <FormItem className="w-full sm:w-56 flex-shrink-0">
              <FormControl>
                <Input
                  {...field}
                  list="project-category-suggestions"
                  placeholder="Category (optional)"
                  className={fieldInputClass}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <ProjectImage index={index} previews={previews} />
      <FormField
        control={control}
        name={`projects.${index}.skills`}
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <ProjectSkills id={`project-skills-${index}`} skills={skills} field={field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={`projects.${index}.about`}
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <Textarea
                {...field}
                placeholder="Project Description *"
                className={`${fieldTextareaClass} min-h-28 sm:min-h-20`}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

export default function ProjectsSection({
  skills,
  fields,
  append,
  remove,
  move,
  control,
  previews,
}) {
  return (
    <div>
      {/* Referenced by every row's Category input via list=; a plain nudge
          toward two sensible starting labels — freelancers don't have to
          settle for "Personal" (see prisma/schema.prisma's Project.category
          comment for why that word specifically gets avoided). Nothing here
          is enforced; the field is still free text. */}
      <datalist id="project-category-suggestions">
        {CATEGORY_SUGGESTIONS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      <SortableList
        items={fields.map((f) => f.id)}
        onReorder={move}
        id="projects-sortable"
      >
        {fields.map((item, index) => (
          <ProjectRow
            key={item.id}
            item={item}
            index={index}
            control={control}
            remove={remove}
            skills={skills}
            previews={previews}
          />
        ))}
      </SortableList>

      <Button
        type="button"
        variant="secondary"
        className="mt-2"
        onClick={() =>
          append({
            order: fields.length,
            name: "",
            live_url: "",
            image: "",
            code_url: "",
            category: "",
            skills: [],
            about: "",
          })
        }
        aria-label="add project"
      >
        Add project
      </Button>
    </div>
  );
}

function SelectedSkill({ skill, onRemove }) {
  const { attributes, listeners, setNodeRef, style } = useSortableItem(skill);
  return (
    <span ref={setNodeRef} style={style} className="inline-flex items-center gap-2 rounded-md bg-espresso px-3 py-1.5 text-sm text-espresso-foreground">
      <span {...attributes} {...listeners} className="inline-flex cursor-grab touch-none items-center gap-2">
        <BrandIcon name={skill} className="size-4" />
        {skillLabel(skill)}
      </span>
      <button type="button" onClick={onRemove} aria-label={`remove skill ${skill}`} className="cursor-pointer">×</button>
    </span>
  );
}

function ProjectSkills({ id, skills, field }) {
  // The unused skills stay hidden until asked for, to keep each project calm.
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const rest = skills
    .filter((s) => !field.value.includes(s))
    .sort((a, b) => a.localeCompare(b));
  const needle = query.trim().toLowerCase();
  const matches = rest.filter(
    (s) => s.includes(needle) || skillLabel(s).toLowerCase().includes(needle),
  );

  const add = (s) => {
    field.onChange([...field.value, s]);
    setQuery("");
  };
  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Used in this project. Drag to reorder.</p>
      <div className="flex flex-wrap items-center gap-2">
        <SortableList id={id} orientation="horizontal" items={field.value} onReorder={(a, b) => field.onChange(arrayMove(field.value, a, b))}>
          {field.value.map((s) => (
            <SelectedSkill key={s} skill={s} onRemove={() => field.onChange(field.value.filter((x) => x !== s))} />
          ))}
        </SortableList>
        {!field.value.length && <span className="text-sm text-destructive">No skills selected</span>}
        {(open || rest.length > 0) && (
          <button
            type="button"
            aria-expanded={open}
            onClick={open ? close : () => setOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-input px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {!open && <Plus aria-hidden="true" className="size-3.5" />}
            {open ? "Done" : "Add skills"}
          </button>
        )}
        {!skills.length && (
          <span className="text-sm text-muted-foreground">Add skills in the Skills section first.</span>
        )}
      </div>

      {open && (
        <div className="rounded-lg border border-border p-3">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
              if (e.key !== "Enter") return;
              e.preventDefault(); // don't submit the whole profile
              if (needle && matches.length) add(matches[0]);
            }}
            placeholder="Search your skills…"
            aria-label="Search your skills"
            className={`${fieldInputClass} mb-3`}
          />
          <div className="flex max-h-40 flex-wrap gap-2 overflow-auto">
            {matches.map((s) => (
              <button key={s} type="button" onClick={() => add(s)} className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:bg-accent">
                <BrandIcon name={s} className="size-4" />
                {skillLabel(s)}
              </button>
            ))}
            {!matches.length && (
              <p className="text-sm text-muted-foreground">
                {rest.length ? "No match." : "All your skills are added."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
