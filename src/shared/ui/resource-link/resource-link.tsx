"use client";

import { css } from "@emotion/css";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ElementType, ReactNode, useCallback, useState } from "react";

import { isAdminAreaPath } from "@/shared/config";
import { cn, isFalsy, usePermissionsAccess } from "@/shared/libs";
import {
  TooltipContent,
  TooltipLockProvider,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";

import { RESOURCE_LINK_TOOLTIP_DELAY_MS } from "./tooltip";

type ResourceLinkContentProps = {
  IconComponent: ElementType;
  displayName: string;
  disabled?: boolean;
  backgroundColor?: string;
  fontColor?: string;
  hideIcon?: boolean;
  /** Status-style badge: accent text, small icon (Figma status badge). */
  pill?: boolean;
  /** No outline, no link: the icon and the name as plain text. */
  plain?: boolean;
};

type ResourceLinkProps<T> = {
  data: T;
  renderTooltip?: (data: T) => ReactNode;
  getDisplayName: (data: T) => string;
  link: string;
  /**
   * Stays a link in the user area too — twins and users. Every other resource
   * (data list options, statuses, classes, …) leads to an admin page, so in
   * the user area it is shown as plain text rather than a disabled link. A
   * user-area link opens unless the user lacks the right for its route;
   * `disabled` only applies in the admin area.
   */
  userAreaLink?: boolean;
  /**
   * The icon in the user area, where only a resource's own picture is shown
   * (a user's avatar, a twin's icon, an option's icon, a status's colour):
   * without one the name goes alone, never a generic system icon. The admin
   * area keeps `IconComponent`.
   */
  userAreaIcon?: ElementType;
} & Pick<
  ResourceLinkContentProps,
  | "IconComponent"
  | "disabled"
  | "backgroundColor"
  | "fontColor"
  | "hideIcon"
  | "pill"
>;

function ResourceLinkContent({
  IconComponent,
  displayName,
  disabled,
  backgroundColor = "transparent",
  fontColor,
  hideIcon,
  pill,
  plain,
}: ResourceLinkContentProps) {
  // Every outlined link has the same shape (the user link's); a status only
  // keeps its accent text and smaller icon.
  const styles = plain
    ? {
        base: "inline-flex items-center h-6 max-w-full",
        borderColor: "",
        hover: "",
        text: "text-foreground",
      }
    : pill
      ? {
          base: "inline-flex items-center h-6 max-w-full border border-border rounded-lg bg-background pl-2 pr-2.5 transition-colors",
          borderColor: "",
          hover: disabled ? "" : "hover:border-link-enabled",
          text: "text-brand-500",
        }
      : {
          base: "inline-flex items-center h-6 max-w-full border border-border rounded-lg px-2 transition-colors",
          borderColor: disabled ? "border-link-disabled" : "",
          hover: disabled
            ? "hover:border-link-disabled"
            : "hover:border-link-enabled",
          text: disabled ? "text-link-disabled" : "text-link-enabled",
        };

  return (
    <div
      // Marks a link drawn as an outlined chip: its own border and padding
      // already inset the text, which a container (an in-place editor) can
      // read to drop its own inset.
      data-resource-link-outlined={plain ? undefined : ""}
      className={cn(
        styles.base,
        styles.borderColor,
        styles.hover,
        styles.text,
        plain
          ? "cursor-default"
          : disabled
            ? "cursor-not-allowed"
            : "cursor-pointer",
        css`
          background-color: ${backgroundColor};
          &:hover {
            border-color: ${plain ? "transparent" : fontColor};
          }
        `
      )}
    >
      {isFalsy(hideIcon) && (
        <i
          className={cn(
            "flex items-center",
            pill ? "h-3 w-3 [&_svg]:h-3 [&_svg]:w-3" : "h-4 w-4",
            css`
              color: ${fontColor};
            `
          )}
        >
          <IconComponent className="h-4 w-4" />
        </i>
      )}

      <span
        className={cn(
          "truncate font-medium",
          pill ? "text-[13px]" : "text-sm",
          !hideIcon && (pill ? "ml-1.5" : "ml-2"),
          css`
            color: ${fontColor};
          `
        )}
      >
        {displayName}
      </span>
    </div>
  );
}

export function ResourceLink<T>({
  IconComponent,
  data,
  renderTooltip,
  getDisplayName,
  link,
  disabled,
  backgroundColor,
  fontColor,
  hideIcon,
  pill,
  userAreaLink,
  userAreaIcon,
}: ResourceLinkProps<T>) {
  const { canForRoute } = usePermissionsAccess();
  const isAdminArea = isAdminAreaPath(usePathname());
  const plain = !isAdminArea && !userAreaLink;
  const displayName = getDisplayName(data);
  const Icon = isAdminArea ? IconComponent : userAreaIcon;
  const noIcon = hideIcon || !Icon;

  // The tooltip is controlled only so that a menu inside it can hold it open:
  // Radix dismisses a tooltip as soon as the pointer heads anywhere but back to
  // the trigger, which is exactly where that menu's items are.
  const [isOpen, setIsOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const handleLockChange = useCallback((locked: boolean) => {
    setIsLocked(locked);
    // Nothing closed the tooltip while the menu held the pointer events, so
    // there is no hover state left to fall back to once the menu is gone.
    if (!locked) setIsOpen(false);
  }, []);

  // Disable the link when the user lacks the *_MANAGE permission for the route
  // it points to. An explicit `disabled` prop still wins.
  const isDisabled =
    plain || (isAdminArea && disabled) || !canForRoute(link, "MANAGE");

  const ResourceLinkWrapper = isDisabled ? (
    <ResourceLinkContent
      IconComponent={Icon ?? IconComponent}
      displayName={displayName}
      disabled={isDisabled}
      backgroundColor={backgroundColor}
      fontColor={fontColor}
      hideIcon={noIcon}
      pill={pill}
      plain={plain}
    />
  ) : (
    <Link
      href={link}
      className="flex max-w-full"
      passHref
      prefetch={false}
      onClick={(e) => e.stopPropagation()}
    >
      <ResourceLinkContent
        IconComponent={Icon ?? IconComponent}
        displayName={displayName}
        backgroundColor={backgroundColor}
        fontColor={fontColor}
        hideIcon={noIcon}
        pill={pill}
      />
    </Link>
  );

  return renderTooltip ? (
    <TooltipProvider
      delayDuration={RESOURCE_LINK_TOOLTIP_DELAY_MS}
      skipDelayDuration={0}
    >
      <TooltipPrimitive.Root open={isOpen || isLocked} onOpenChange={setIsOpen}>
        <TooltipTrigger asChild>
          <span className="inline-flex max-w-full">{ResourceLinkWrapper}</span>
        </TooltipTrigger>
        <TooltipContent className="bg-card border-border overflow-visible rounded-xl border p-0">
          <TooltipLockProvider onLockChange={handleLockChange}>
            {renderTooltip(data)}
          </TooltipLockProvider>
        </TooltipContent>
      </TooltipPrimitive.Root>
    </TooltipProvider>
  ) : (
    <span className="inline-flex max-w-full">{ResourceLinkWrapper}</span>
  );
}
