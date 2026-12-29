import React from "react";

import { cn } from "@/shared/libs";
import { BaseSvgIcon, IconProps } from "@/shared/ui";

// Drawn as a 2px stroke on a 24px grid, the weight of the lucide icons it
// sits next to.
export function FactoryPipelineStepIcon({
  className,
  ...props
}: React.SVGProps<SVGSVGElement> & IconProps) {
  return (
    <BaseSvgIcon
      className={cn("fill-none", className)}
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M2 19h6.5v-7h7V5H22" />
    </BaseSvgIcon>
  );
}
