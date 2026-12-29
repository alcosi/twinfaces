import React from "react";

import { cn } from "@/shared/libs";
import { BaseSvgIcon, IconProps } from "@/shared/ui";

// Drawn as a 2px stroke on a 24px grid, the weight of the lucide icons it
// sits next to.
export function TwinIcon({
  className,
  ...props
}: React.SVGProps<SVGSVGElement> & IconProps) {
  return (
    <BaseSvgIcon
      className={cn("fill-none", className)}
      viewBox="-14.4 -9.9 118.8 118.8"
      strokeWidth={9.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M7 0v72c0 14 7 20.5 18 20.5s17-6.5 19.5-22.5M3 24h24" />
      <path
        d="M7 0v72c0 14 7 20.5 18 20.5s17-6.5 19.5-22.5M3 24h24"
        transform="rotate(180 45 49.5)"
      />
      <circle cx="45" cy="49.5" r="6" fill="currentColor" stroke="none" />
    </BaseSvgIcon>
  );
}
