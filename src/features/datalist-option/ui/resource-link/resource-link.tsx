"use client";

import { Option } from "lucide-react";

import { DataListOptionV1 } from "@/entities/datalist-option";
import { PlatformArea } from "@/shared/config";
import { isPopulatedString } from "@/shared/libs";
import { Avatar, ResourceLink } from "@/shared/ui";

import { DatalistOptionResourceTooltip } from "./tooltip";

type Props = {
  data: DataListOptionV1;
  disabled?: boolean;
  withTooltip?: boolean;
};

export function DatalistOptionResourceLink({
  data,
  disabled,
  withTooltip,
}: Props) {
  const link = `/${PlatformArea.core}/datalist-options/${data.id}`;
  // The option's own icon (a URL, e.g. an SVG), else the generic one.
  const iconUrl = isPopulatedString(data.icon) ? data.icon : undefined;

  return (
    <ResourceLink
      IconComponent={
        iconUrl ? () => <Avatar url={iconUrl} size="sm" unoptimized /> : Option
      }
      // User area: the option's own icon only, no generic one.
      userAreaIcon={
        iconUrl
          ? () => <Avatar url={iconUrl} size="sm" unoptimized />
          : undefined
      }
      data={data}
      disabled={disabled}
      renderTooltip={
        withTooltip
          ? (data) => <DatalistOptionResourceTooltip data={data} link={link} />
          : undefined
      }
      getDisplayName={(data): string =>
        isPopulatedString(data.name) ? data.name : "N/A"
      }
      link={link}
    />
  );
}
