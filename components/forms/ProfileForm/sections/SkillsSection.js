// components/forms/ProfileForm/sections/SkillsSection.js

import { skillLabel } from "@/lib/skillLabel";
import BrandIcon from "@/components/BrandIcon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { categorizedSkills, skills as known } from "@/constants";
import { useCallback, useState } from "react";
import { skillExistsInCategories } from "@/utils";
import { arrayMove } from "@dnd-kit/sortable";
import { GripVertical, X } from "lucide-react";
import SortableList from "../shared/SortableList";
import { useSortableItem } from "../shared/DragHandle";
import { fieldInputClass } from "../shared/formFieldStyles";

const SkillItem = ({ skill, onClick }) => (
  <div
    onClick={onClick}
    className="text-sm px-2 py-1.5 ml-2 opacity-80 hover:bg-secondary hover:opacity-100 flex gap-x-4 items-center cursor-pointer transition-colors"
    aria-label={`add skill ${skill}`}
  >
    <BrandIcon name={skill} src={known[skill]?.icon} className="size-4" />
    {skillLabel(skill)}
  </div>
);

function SortableSkillBadge({ skill, onRemove }) {
  // The skill string itself is the sortable id here — safe because skills
  // are already enforced unique before being added.
  const { attributes, listeners, setNodeRef, style } = useSortableItem(skill);

  return (
    <div ref={setNodeRef} style={style} className="my-1.5 mx-1 inline-flex">
      <Badge
        variant="default"
        className="rounded-md cursor-grab active:cursor-grabbing touch-none gap-1.5 pl-1.5"
      >
        <span {...attributes} {...listeners} className="inline-flex items-center gap-1.5">
        <GripVertical className="w-3 h-3 opacity-50" />
        <BrandIcon name={skill} src={known[skill]?.icon} className="size-4 [img&]:invert" />
        {skillLabel(skill)}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="opacity-60 hover:opacity-100 transition-opacity"
          aria-label={`remove skill ${skill}`}
        >
          <X className="w-3 h-3" />
        </button>
      </Badge>
    </div>
  );
}

export default function SkillsSection({
  fields: skills,
  append,
  remove,
  setValue,
}) {
  const [skillSearchQuery, setSkillSearchQuery] = useState("");

  const handleAddSkill = useCallback(
    (skill) => {
      const trimmedSkill = skill.trim();
      // Appended to the end — the user's chosen order is preserved, not re-sorted.
      if (!skills.includes(trimmedSkill) && trimmedSkill) {
        append(trimmedSkill);
        setSkillSearchQuery("");
      }
    },
    [skills, append],
  );

  const handleReorder = useCallback(
    (oldIndex, newIndex) => {
      setValue("skills", arrayMove(skills, oldIndex, newIndex));
    },
    [skills, setValue],
  );

  const filteredSkills = Object.entries(categorizedSkills).flatMap(
    ([category, { skills: skillSet, title }]) => {
      const availableSkills = Object.entries(skillSet).filter(
        ([skill]) =>
          !skills.includes(skill) && skill.includes(skillSearchQuery),
      );

      return availableSkills.length ? (
        <div key={category} className="select-none">
          <p className="text-sm capitalize text-bronze-text mb-2">
            {title}
          </p>
          {availableSkills.map(([skill]) => (
            <SkillItem
              key={skill}
              skill={skill}
              onClick={() => handleAddSkill(skill)}
            />
          ))}
          <Separator className="my-4" />
        </div>
      ) : (
        []
      );
    },
  );

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="md:h-[333px] w-full border-y border-border py-4 flex flex-wrap items-start content-start overflow-auto">
        <SortableList
          items={skills}
          onReorder={handleReorder}
          orientation="horizontal"
          id="skills-sortable"
        >
          {skills.map((item, index) => (
            <SortableSkillBadge
              key={item}
              skill={item}
              onRemove={() => remove(index)}
            />
          ))}
        </SortableList>
        {!skills.length && (
          <div className="w-full text-center self-center opacity-35 text-sm">
            No skills selected
          </div>
        )}
      </div>
      <div className="flex h-[333px] flex-col border-y border-border">
        {/* Sits above the list, not on top of it, so nothing is ever hidden */}
        <div className="flex shrink-0 gap-2 px-4 pt-4">
          <Input
            placeholder="Search a skill to add..."
            value={skillSearchQuery}
            onChange={(e) => {
              const skillToSave = e.target.value?.toLowerCase()?.trim();
              if (skillToSave.length <= 30) setSkillSearchQuery(skillToSave);
            }}
            className={`w-full ${fieldInputClass}`}
          />
          {skillSearchQuery && !skillExistsInCategories(skillSearchQuery) && (
            <Button
              type="button"
              variant="secondary"
              className="flex-shrink-0"
              onClick={() => handleAddSkill(skillSearchQuery)}
              aria-label={`add skill ${skillSearchQuery}`}
            >
              Add
            </Button>
          )}
        </div>
        <ScrollArea className="min-h-0 flex-1 px-4 pt-4">
          {filteredSkills}
        </ScrollArea>
      </div>
    </div>
  );
}
