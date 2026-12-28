import { fetchWT012Face } from "@/entities/face";
import { withRedirectOnUnauthorized } from "@/features/auth";
import { cn, isFalsy, safe } from "@/shared/libs";

import { StatusAlert } from "../../../components";
import { WidgetFaceProps } from "../../types";
import { WT012Client } from "./wt012-client";

/**
 * WT012 — the worklog (time spent) of a twin as a table.
 *
 * Entries come from the backend-configured worklog search
 * (`worklogSearchId`), whose context (`worklogSearchParams`) is passed on as
 * is: the backend has already restricted it to the pointed twin. The pointed
 * twin's actions decide whether time can be logged (WORKLOG_ADD) and whether
 * it can be logged for someone else (WORKLOG_ADD_ALIEN); edit and delete are
 * decided per entry by its own `worklogActions`.
 */
export async function WT012({ twinId, widget, className }: WidgetFaceProps) {
  const result = await safe(
    withRedirectOnUnauthorized(() =>
      fetchWT012Face(widget.widgetFaceId, twinId)
    )
  );

  if (!result.ok || !result.data.widget) {
    return (
      <StatusAlert variant="error" message="Widget WT012 failed to load." />
    );
  }

  const {
    id,
    label,
    pointedTwinId,
    worklogSearchId,
    worklogSearchParams,
    alienUserSearchId,
    alienUserSearchParams,
    styleClasses,
  } = result.data.widget;
  const worklogTwinId = pointedTwinId ?? twinId;

  if (isFalsy(worklogSearchId)) {
    return (
      <StatusAlert
        variant="warn"
        title="Widget WT012 is not configured"
        message="The widget has no worklog search configured."
      />
    );
  }

  const actions =
    result.data.relatedObjects?.twinMap?.[worklogTwinId]?.actions ?? [];

  return (
    <div data-face-id={id} className={cn(className, styleClasses)}>
      <WT012Client
        title={label || "Worklog"}
        twinId={worklogTwinId}
        worklogSearchId={worklogSearchId}
        worklogSearchParams={worklogSearchParams}
        alienUserSearchId={alienUserSearchId}
        alienUserSearchParams={alienUserSearchParams}
        canAdd={actions.includes("WORKLOG_ADD")}
        canAddAlien={actions.includes("WORKLOG_ADD_ALIEN")}
      />
    </div>
  );
}
