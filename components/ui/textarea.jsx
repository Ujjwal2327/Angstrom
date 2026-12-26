import { cn } from "@/lib/utils";

function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn("min-h-20 py-2.5 leading-relaxed w-full min-w-0 border-0 border-b border-input bg-transparent px-0 text-base text-foreground transition-colors duration-300 ease-silk placeholder:text-muted-foreground focus-visible:border-bronze focus-visible:outline-none focus-visible:shadow-[0_1px_0_0_var(--bronze)] disabled:cursor-not-allowed disabled:opacity-55 aria-[invalid=true]:border-destructive", className)}
      {...props}
      // Empty database fields arrive as null, which React rejects for inputs.
      {...(props.value === null && { value: "" })}
    />
  );
}

export { Textarea };
