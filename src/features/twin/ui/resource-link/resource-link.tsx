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

type Props = {
  data: Twin;
  disabled?: boolean;
  withTooltip?: boolean;
};

/** The twin's main alias; its name, then a short id when it has none. */
function getTwinLinkLabel({ mainAlias, name, id }: Twin): string {
  if (isPopulatedString(mainAlias)) return mainAlias;
  if (isPopulatedString(name)) return name;

  return id ? shortenUUID(id) : "N/A";
}

export function TwinResourceLink({ data, disabled, withTooltip }: Props) {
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
      data={data}
      disabled={disabled}
      renderTooltip={
        withTooltip
          ? (data) => (
              <TwinResourceTooltip data={data} link={link} iconUrl={iconUrl} />
            )
          : undefined
      }
      getDisplayName={getTwinLinkLabel}
      userAreaLink
      link={link}
    />
  );
}
