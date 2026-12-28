"use client";

import { usePathname } from "next/navigation";

import { isAdminAreaPath } from "@/shared/config";
import { isPopulatedString } from "@/shared/libs";
import { Avatar } from "@/shared/ui";

import { DataListOptionV1 } from "../api";

/**
 * An option as a picker shows it: in the user area with its own icon (a URL,
 * e.g. an SVG) when it has one, as the selected value shows it too; the admin
 * area keeps the bare name.
 */
export function DatalistOptionItem({ option }: { option: DataListOptionV1 }) {
  const isAdminArea = isAdminAreaPath(usePathname());
  const name = option.name ?? option.id ?? "";

  if (isAdminArea || !isPopulatedString(option.icon)) return <>{name}</>;

  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar url={option.icon} size="sm" unoptimized className="shrink-0" />
      <span className="truncate">{name}</span>
    </span>
  );
}
