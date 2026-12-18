"use client";

import { DropCacheButton } from "@/features/ui/drop-cache-button";
import { ThemeToggle } from "@/features/ui/theme-toggle";

import { UserMenu } from "./user-menu";

/** Right side of the page header: cache drop (if permitted), theme, user. */
export function HeaderActions() {
  return (
    <div className="flex shrink-0 items-center gap-4">
      <DropCacheButton />
      <ThemeToggle />
      <UserMenu />
    </div>
  );
}

/**
 * Header bar shared by the URL and twin breadcrumb headers. Spans the full
 * content width (cancels the page's horizontal padding).
 */
export const HEADER_CLASS =
  "border-border bg-background sticky top-0 z-30 -mx-8 flex h-(--header-height) shrink-0 items-center justify-between gap-4 border-b px-4";
