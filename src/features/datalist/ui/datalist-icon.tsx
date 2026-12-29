import React from "react";

import { cn } from "@/shared/libs";
import { BaseSvgIcon, IconProps } from "@/shared/ui";

// Drawn as a 2px stroke on a 24px grid, the weight of the lucide icons it
// sits next to.
export function DatalistIcon({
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
      <circle cx="5" cy="5" r="2" />
      <circle cx="5" cy="12" r="2" />
      <circle cx="5" cy="19" r="2" />
      <path d="M11 5h10M11 12h10M11 19h10" />
    </BaseSvgIcon>
  );
}
