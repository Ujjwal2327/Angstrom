import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-[0.8125rem] font-normal transition-colors duration-300 ease-silk",
  {
    variants: {
      variant: {
        default: "border-transparent bg-espresso text-espresso-foreground",
        secondary: "border-transparent bg-sand text-foreground",
        outline: "border-border text-foreground",
        destructive: "border-transparent bg-destructive text-destructive-foreground",
        ghost: "border-border text-muted-foreground hover:bg-sand hover:text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({ className, variant, ...props }) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
