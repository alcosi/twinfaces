import React from "react";

import { cn } from "@/shared/libs";
import { BaseSvgIcon, IconProps } from "@/shared/ui";

// Drawn as a 2px stroke on a 24px grid, the weight of the lucide icons it
// sits next to.
export function TwinClassIcon({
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
      <circle cx="12" cy="12" r="10" />
      <path d="M8.1 9.7A4.5 4.5 0 1 1 8.1 14.3" />
    </BaseSvgIcon>
  );
}
