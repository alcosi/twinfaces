"use client";

import { usePathname } from "next/navigation";

import { formatTwinDisplay } from "@/entities/twin";
import { Twin } from "@/entities/twin/server";
import { PlatformArea } from "@/shared/config";
import { ResourceLink } from "@/shared/ui";

import { TwinIcon } from "../twin-icon";
import { TwinResourceTooltip } from "./tooltip";

type Props = {
  data: Twin;
  disabled?: boolean;
  withTooltip?: boolean;
};

export function TwinResourceLink({ data, disabled, withTooltip }: Props) {
  // Outside the admin area (/core) a twin opens on its user-facing page.
  const pathname = usePathname();
  const isAdminArea = pathname?.startsWith(`/${PlatformArea.core}`);
  const link = isAdminArea
    ? `/${PlatformArea.core}/twins/${data.id}`
    : `/${PlatformArea.browse}/${data.id}`;

  return (
    <ResourceLink
      IconComponent={TwinIcon}
      data={data}
      disabled={disabled}
      renderTooltip={
        withTooltip
          ? (data) => <TwinResourceTooltip data={data} link={link} />
          : undefined
      }
      getDisplayName={formatTwinDisplay}
      link={link}
    />
  );
}
