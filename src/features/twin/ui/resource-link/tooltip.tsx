import { formatTwinDisplay } from "@/entities/twin";
import { TwinClass_DETAILED } from "@/entities/twin-class";
import { Twin } from "@/entities/twin/server";
import { formatIntlDate } from "@/shared/libs";
import { Avatar, ResourceLinkTooltip } from "@/shared/ui";

import { TwinClassResourceLink } from "../../../../features/twin-class/ui";
import { TwinClassStatusResourceLink } from "../../../../features/twin-status/ui";
import { UserResourceLink } from "../../../../features/user/ui";
import { TwinIcon } from "../twin-icon";

type Props = {
  data: Twin;
  link: string;
  /** The twin's icon, as its link shows it. */
  iconUrl?: string;
  /** Without `iconUrl`, the generic twin icon; else no icon. */
  fallbackIcon?: boolean;
};

export function TwinResourceTooltip({
  data,
  link,
  iconUrl,
  fallbackIcon = true,
}: Props) {
  return (
    <ResourceLinkTooltip uuid={data.id!} link={link}>
      <ResourceLinkTooltip.Header
        title={formatTwinDisplay(data)}
        iconSource={
          iconUrl ? (
            <Avatar url={iconUrl} alt={data.name ?? "Icon"} unoptimized />
          ) : fallbackIcon ? (
            TwinIcon
          ) : undefined
        }
      />

      <ResourceLinkTooltip.Main>
        {data.description && <p>{data.description}</p>}
        {data.twinClass && (
          <ResourceLinkTooltip.Item title="Class">
            <TwinClassResourceLink
              data={data.twinClass as TwinClass_DETAILED}
            />
          </ResourceLinkTooltip.Item>
        )}
        {data.status && (
          <ResourceLinkTooltip.Item title="Status">
            <TwinClassStatusResourceLink
              data={data.status}
              twinClassId={data.twinClassId!}
            />
          </ResourceLinkTooltip.Item>
        )}
        {data.authorUser && (
          <ResourceLinkTooltip.Item title="Author">
            <UserResourceLink data={data.authorUser} />
          </ResourceLinkTooltip.Item>
        )}
        {data.assignerUser && (
          <ResourceLinkTooltip.Item title="Assigner">
            <UserResourceLink data={data.assignerUser} />
          </ResourceLinkTooltip.Item>
        )}
        {data.createdAt && (
          <ResourceLinkTooltip.Item title="Created at">
            {formatIntlDate(data.createdAt, "datetime-local")}
          </ResourceLinkTooltip.Item>
        )}
      </ResourceLinkTooltip.Main>
    </ResourceLinkTooltip>
  );
}
