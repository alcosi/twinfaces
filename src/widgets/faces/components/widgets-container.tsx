import { ReactNode } from "react";

import { KEY_TO_ID_PERMISSION_MAP } from "@/entities/permission/server";
import { isAuthUserGranted } from "@/entities/user/server";
import { ViewAsAdminButton } from "@/features/twin/ui";
import { MasonryLayout } from "@/features/ui/masonry";
import { PartialFields, cn } from "@/shared/libs";

import { WidgetRenderer } from "../widgets";
import { Widget } from "../widgets/types";

type Props = {
  /** Marks a PG002 tab's widgets in the DOM; the page itself is marked by
   * the layout renderer. */
  tabId?: string;
  className?: string | string[];
  widgets: Widget[];
  twinId?: string;
  /** Off where another container on the page already shows the button. */
  showAdminButton?: boolean;
};

export async function WidgetsContainer({
  tabId,
  className,
  widgets,
  twinId,
  showAdminButton = true,
}: Props) {
  const isAdmin =
    showAdminButton &&
    (await isAuthUserGranted({
      permission: KEY_TO_ID_PERMISSION_MAP.DOMAIN_MANAGE,
    }));

  return (
    <section data-face-tab-id={tabId}>
      <MasonryLayout className={cn(className)}>
        {mapWidgetsToNodes(widgets, twinId)}
      </MasonryLayout>
      {isAdmin && twinId && <ViewAsAdminButton twinId={twinId} />}
    </section>
  );
}

function mapWidgetsToNodes(
  widgets: PartialFields<Widget, "id" | "widgetFaceId">[],
  twinId?: string
): ReactNode[] {
  return widgets
    .filter((w): w is Widget => !!w.id && !!w.widgetFaceId)
    .map((widget) => {
      return (
        <WidgetRenderer
          key={widget.id}
          twinId={twinId}
          widget={widget}
          className={cn(widget.styleClasses)}
        />
      );
    });
}
