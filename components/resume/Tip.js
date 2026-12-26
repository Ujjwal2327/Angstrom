"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// The span still gets hover when the button inside is disabled.
export default function Tip({ text, children }) {
  if (!text) return children;
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex shrink-0">{children}</span>
        </TooltipTrigger>
        <TooltipPrimitive.Portal>
          <TooltipContent className="print:hidden">{text}</TooltipContent>
        </TooltipPrimitive.Portal>
      </Tooltip>
    </TooltipProvider>
  );
}
