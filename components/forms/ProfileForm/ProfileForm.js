// components/forms/ProfileForm/ProfileForm.js
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { formSchema } from "./schemas/formSchema";
import BasicInfoSection from "./sections/BasicInfoSection";
import SectionOrderSection from "./sections/SectionOrderSection";
import HighlightsSection from "./sections/HighlightsSection";
import ProfilesSection from "./sections/ProfilesSection";
import SkillsSection from "./sections/SkillsSection";
import ExperienceSection from "./sections/ExperienceSection";
import ProjectsSection from "./sections/ProjectsSection";
import EducationSection from "./sections/EducationSection";
import FormSectionShell from "./shared/FormSectionShell";
import AiImportDialog from "./shared/AiImportDialog";
import ResumePicker from "./shared/ResumePicker";
import { getFormDefaultValues } from "./shared/getFormDefaultValues";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/ui/Spinner";
import { CheckCircle } from "lucide-react";
import { readJson } from "@/lib/readJson";

// Empty and missing count as the same, so typing and then erasing is no change.
const comparable = (v) => {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(comparable);
  if (!v || typeof v !== "object") return v;
  return Object.fromEntries(
    Object.keys(v)
      .sort()
      .filter((k) => v[k] !== "" && v[k] != null)
      .map((k) => [k, comparable(v[k])]),
  );
};

export default function ProfileForm({ user, previews, resumes }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: getFormDefaultValues(user),
  });

  const { control, handleSubmit, watch, setValue, formState } = form;

  const { append: appendSkill, remove: removeSkill } = useFieldArray({
    control,
    name: "skills",
  });
  const {
    fields: experienceFields,
    append: appendExperience,
    remove: removeExperience,
    move: moveExperience,
  } = useFieldArray({ control, name: "experience" });
  const {
    fields: projectFields,
    append: appendProject,
    remove: removeProject,
    move: moveProject,
  } = useFieldArray({ control, name: "projects" });
  const {
    fields: educationFields,
    append: appendEducation,
    remove: removeEducation,
    move: moveEducation,
  } = useFieldArray({ control, name: "education" });

  const changed =
    JSON.stringify(comparable(watch())) !==
    JSON.stringify(comparable(formState.defaultValues));

  const skills = watch("skills");
  const sectionOrder = watch("sectionOrder");

  const onSubmit = async (formdata) => {
    if (!changed) {
      toast.info("No changes to save.");
      return;
    }
    try {
      setLoading(true);
      const response = await fetch("/api/user", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formdata),
      });
      const data = await readJson(response);
      if (data.user) {
        toast.success("Portfolio saved.", {
          icon: <CheckCircle className="text-success" size={16} />,
        });
        router.push(`/users/${data.user.username}`);
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // Populates the form from the AI's JSON so the person can review every
  // field before saving. Does NOT touch the database — Save still goes
  // through the normal onSubmit flow above, unchanged.
  //
  // BUGFIX: plain form.reset(data) re-baselines react-hook-form's internal
  // _defaultValues to the AI's data — so if the person then clicked Save
  // without touching anything else, onSubmit's isSameObject(formdata,
  // _defaultValues) check compared the AI data against itself and always
  // matched, firing "No changes to save." even though the AI import clearly
  // changed things relative to what's actually saved in the DB.
  // { keepDefaultValues: true } updates the visible field values as before,
  // but leaves _defaultValues pointing at the original, pre-import data —
  // so the dirty check (and formState.isDirty) correctly sees a difference.
  const handleAiApply = (data) => {
    form.reset(data, { keepDefaultValues: true });
    form.trigger();
  };

  const handleKeyDown = (e) => {
    const skipTags = ["INPUT", "DIV"];
    if (e.key === "Enter" && skipTags.includes(e.target.tagName))
      e.preventDefault();
  };

  function handleErrors(errors) {
    for (const key of Object.keys(errors)) {
      if (errors[key]?.root?.message) {
        toast.error(errors[key].root.message);
        return;
      }
    }
    if (!errors.projects?.length) return;
    for (const key of errors.projects) {
      if (key?.skills?.message) {
        toast.error(key.skills.message);
        return;
      }
    }
  }

  useEffect(() => {
    handleErrors(formState.errors);
  }, [formState.errors]);

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        onKeyDown={loading ? (e) => e.preventDefault() : handleKeyDown}
        className={`w-full ${loading ? "loading opacity-50 pointer-events-none" : ""}`}
      >
        {/* AI import — optional, sits above every section since it can
            populate all of them at once.
            BUGFIX: this used to have no top padding, so it sat flush against
            the edit page's sticky "editing / @username" header (that header
            has no bottom margin of its own — the original first section,
            FormSectionShell, supplied the gap via its own py-14). Matching
            that same top padding here restores the gap. */}
        <div className="mt-10 flex flex-col gap-4 border-b border-border pb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="mb-1 text-2xl">Import with AI</h2>
            <p className="text-sm text-muted-foreground max-w-md">
              Let an AI research your links and rewrite the whole profile in one
              pass — you review everything below before saving.
            </p>
          </div>
          <AiImportDialog user={user} onApply={handleAiApply} />
        </div>

        <FormSectionShell index="01" title="basic info">
          <BasicInfoSection user={user} control={control} />
        </FormSectionShell>

        <FormSectionShell
          index="02"
          title="arrange sections"
          description="Drag to set the order these appear in on your live profile — lead with whatever makes the strongest case for you. A section only shows up once it actually has something in it, no matter where you put it."
        >
          <SectionOrderSection order={sectionOrder} setValue={setValue} />
        </FormSectionShell>

        <FormSectionShell
          index="03"
          title="highlights"
          description="The things you most want noticed, shown in three columns."
        >
          <HighlightsSection control={control} />
        </FormSectionShell>

        <FormSectionShell
          index="04"
          title="profiles"
          description="Link your presence elsewhere — GitHub, LinkedIn, competitive programming, etc."
        >
          <ProfilesSection control={control} />
        </FormSectionShell>

        <FormSectionShell
          index="05"
          title="skills"
          description="Drag to reorder. Skills you place first appear largest on your public profile."
        >
          <SkillsSection
            fields={skills}
            append={appendSkill}
            remove={removeSkill}
            setValue={setValue}
          />
        </FormSectionShell>

        <FormSectionShell
          index="06"
          title="experience"
          description="Most recent or most relevant first gives the strongest read."
        >
          <ExperienceSection
            fields={experienceFields}
            append={appendExperience}
            remove={removeExperience}
            move={moveExperience}
            control={control}
          />
        </FormSectionShell>

        <FormSectionShell
          index="07"
          title="projects"
          description="Add a live link to get an automatic screenshot — otherwise we show your GitHub repo card. Give a couple of projects the same Category and a filter appears automatically on your live profile."
        >
          <ProjectsSection
            previews={previews}
            skills={skills}
            fields={projectFields}
            append={appendProject}
            remove={removeProject}
            move={moveProject}
            control={control}
          />
        </FormSectionShell>

        <FormSectionShell index="08" title="education">
          <EducationSection
            fields={educationFields}
            append={appendEducation}
            remove={removeEducation}
            move={moveEducation}
            control={control}
          />
        </FormSectionShell>

        <FormSectionShell
          index="09"
          title="resume"
          description="Pick the resume your portfolio’s Resume button opens. The one you pick gets a public link, so anyone can see everything on it, including your email and phone number. This saves right away. A resume you switch away from stays public until you turn that off with its share button."
        >
          <ResumePicker resumes={resumes} />
        </FormSectionShell>

        {changed && (
        <div className="sticky bottom-4 z-20 mt-10 flex items-center justify-end gap-3 rounded-xl border border-border bg-card/95 p-3 shadow-float backdrop-blur">
          <span className="mr-auto pl-2 text-sm text-muted-foreground">Unsaved changes</span>
          <Button type="button" variant="ghost" disabled={loading} onClick={() => form.reset()}>
            Discard
          </Button>
          <Button type="submit" disabled={loading} aria-label="Save your portfolio changes">
            {loading ? <>Saving <Spinner className="size-4" /></> : "Save changes"}
          </Button>
        </div>
        )}
      </form>
    </Form>
  );
}
