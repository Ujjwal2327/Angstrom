// components/forms/ProfileForm/sections/ProfilesSection.js

"use client";
import BrandIcon from "@/components/BrandIcon";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { profiles } from "@/constants";
import Link from "next/link";
import { fieldInputClass } from "../shared/formFieldStyles";

export default function ProfilesSection({ control }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Object.keys(profiles).map((profileName) => (
        <FormField
          key={profileName}
          control={control}
          name={`profiles.${profileName}`}
          render={({ field }) => (
            <FormItem
              className={`flex items-center gap-3 space-y-0 rounded-lg border px-3 py-2 transition ${
                field.value?.trim()
                  ? "border-bronze bg-sand font-medium"
                  : "border-dashed border-border [&_svg]:opacity-40"
              }`}
            >
              <FormLabel className="flex-shrink-0">
                <Link
                  aria-label={profiles[profileName].name}
                  href={
                    field.value
                      ? `${profiles[profileName].base_url}${field.value}`
                      : profiles[profileName].base_url
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {/* BUGFIX: not every source SVG under /icons/profiles is
                      perfectly square. Tailwind's preflight sets
                      `img { height: auto }`, which — combined with the fixed
                      width/height props below — let the browser compute an
                      effective height that didn't match what was declared,
                      triggering Next's "width or height modified, but not
                      the other" dev warning (seen for codechef, discord,
                      geeksforgeeks, leetcode). Pinning both dimensions with
                      an explicit utility class overrides the preflight rule
                      and keeps every icon in a consistent square slot. */}
                  <BrandIcon name={profileName} src={`/icons/profiles/${profileName}.svg`} className="size-5" />
                </Link>
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder={`${profiles[profileName].name} username`}
                  className={`${fieldInputClass} h-auto border-0 bg-transparent py-1 focus-visible:shadow-none`}
                />
              </FormControl>
            </FormItem>
          )}
        />
      ))}
    </div>
  );
}
