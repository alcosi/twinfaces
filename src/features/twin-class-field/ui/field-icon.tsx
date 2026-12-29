import React from "react";

import { cn } from "@/shared/libs";
import { BaseSvgIcon, IconProps } from "@/shared/ui";

// Drawn as a 2px stroke on a 24px grid, the weight of the lucide icons it
// sits next to.
export function FieldIcon({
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
      <path d="M12 3l7 9-7 9-7-9z" />
    </BaseSvgIcon>
  );
}
