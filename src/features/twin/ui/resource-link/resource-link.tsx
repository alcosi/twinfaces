"use client";

import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";

import { getTwinClassThemeIcon } from "@/entities/twin-class";
import { buildTwinUrl } from "@/entities/twin/libs/url";
import { Twin } from "@/entities/twin/server";
import { PlatformArea } from "@/shared/config";
import { isPopulatedString, shortenUUID } from "@/shared/libs";
import { Avatar, ResourceLink } from "@/shared/ui";

import { TwinIcon } from "../twin-icon";
import { TwinResourceTooltip } from "./tooltip";

/**
 * How a twin link reads (TWINS-987 `displayMode`, FE-owned vocabulary),
 * matched case-insensitively. Unknown or absent: the default label.
 */
export type TwinLinkDisplayMode =
  | "NAME"
  | "MAIN_ALIAS"
  | "MAIN_ALIAS_AND_NAME"
  /** The token's first spelling in the TWINS-987 handoff; same rendering. */
  | "MAIN_ALIAS_NAME";

type Props = {
  data: Twin;
  disabled?: boolean;
  withTooltip?: boolean;
  /** The face config's `displayMode` for this value. */
  displayMode?: string;
};

/**
 * The label of a twin link. By default the main alias, else the name; a
 * display mode picks the name, the alias, or both. A missing part falls back
 * to the default, and a twin with neither shows a short id.
 */
export function getTwinLinkLabel(twin: Twin, displayMode?: string): string {
  const { mainAlias, name, id } = twin;
  const alias = isPopulatedString(mainAlias) ? mainAlias : undefined;
  const title = isPopulatedString(name) ? name : undefined;

  // The face config is typed in by hand: `name` and `NAME` are one mode.
  switch (
    displayMode?.trim().toUpperCase() as TwinLinkDisplayMode | undefined
  ) {
    case "NAME":
      if (title) return title;
      break;
    case "MAIN_ALIAS":
      if (alias) return alias;
      break;
    case "MAIN_ALIAS_AND_NAME":
    case "MAIN_ALIAS_NAME":
      if (alias && title) return `${alias} ${title}`;
      break;
  }

  return alias ?? title ?? (id ? shortenUUID(id) : "N/A");
}

export function TwinResourceLink({
  data,
  disabled,
  withTooltip,
  displayMode,
}: Props) {
  // Outside the admin area (/core) a twin opens on its user-facing page.
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const isAdminArea = pathname?.startsWith(`/${PlatformArea.core}`);
  const link = isAdminArea
    ? `/${PlatformArea.core}/twins/${data.id}`
    : // The canonical URL (alias), not `/browse/{id}` swapped on arrival.
      (buildTwinUrl(data) ?? `/${PlatformArea.browse}/${data.id}`);
  // The twin's icon (the backend falls back to its class's); without one, the
  // class icon when the class is loaded with the twin.
  const iconUrl =
    data.iconUrl ?? getTwinClassThemeIcon(data.twinClass, resolvedTheme);

  return (
    <ResourceLink
      IconComponent={
        iconUrl
          ? () => <Avatar url={iconUrl} size="sm" unoptimized />
          : TwinIcon
      }
      // User area: the twin's own icon only, no class or generic fallback.
      userAreaIcon={
        data.iconUrl
          ? () => <Avatar url={data.iconUrl!} size="sm" unoptimized />
          : undefined
      }
      data={data}
      disabled={disabled}
      renderTooltip={
        withTooltip
          ? (data) => (
              <TwinResourceTooltip
                data={data}
                link={link}
                // The same icon as the link: in the user area the twin's own
                // icon or none, in the admin area with the class and generic
                // fallbacks.
                iconUrl={isAdminArea ? iconUrl : data.iconUrl}
                fallbackIcon={isAdminArea}
              />
            )
          : undefined
      }
      getDisplayName={(twin) => getTwinLinkLabel(twin, displayMode)}
      userAreaLink
      link={link}
    />
  );
}
