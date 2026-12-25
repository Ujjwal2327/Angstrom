import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const MagicButton = ({ title, href, icon, position, className }) => (
  <Link
    href={href}
    aria-label={title}
    className={cn(
      buttonVariants({ size: "lg" }),
      position !== "right" && "flex-row-reverse",
      className,
    )}
  >
    <span>{title}</span>
    {icon}
  </Link>
);
