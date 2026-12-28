import { fetchWT013Face } from "@/entities/face";
import { withRedirectOnUnauthorized } from "@/features/auth";
import { cn, isFalsy, isPopulatedString, safe } from "@/shared/libs";

import { StatusAlert } from "../../../components";
import { WidgetFaceProps } from "../../types";
import { WT013Client } from "./wt013-client";

/**
 * WT013 — the members of a twin: users in its space roles, as a table grouped
 * by role.
 *
 * Every list comes from a configured search with its ready context, re-sent
 * as is (TWINS-990): the members (`spaceRoleUserSearchId`), the roles a user
 * can be added to (`spaceRoleSearchId`) and the users to add (`userSearchId`).
 * The pointed twin is the space the roles belong to.
 */
export async function WT013({ twinId, widget, className }: WidgetFaceProps) {
  const result = await safe(
    withRedirectOnUnauthorized(() =>
      fetchWT013Face(widget.widgetFaceId, twinId)
    )
  );

  if (!result.ok || !result.data.widget) {
    return (
      <StatusAlert variant="error" message="Widget WT013 failed to load." />
    );
  }

  const {
    id,
    label,
    pointedTwinId,
    spaceRoleUserSearchId,
    spaceRoleUserSearchParams,
    spaceRoleSearchId,
    spaceRoleSearchParams,
    userSearchId,
    userSearchParams,
    styleClasses,
  } = result.data.widget;

  if (isFalsy(spaceRoleUserSearchId)) {
    return (
      <StatusAlert
        variant="warn"
        title="Widget WT013 is not configured"
        message="The widget has no member search configured."
      />
    );
  }

  // Adding needs both pickers; their searches default to UNLIMITED, so a
  // missing one is a config gap rather than "no restriction".
  const canConfigureAdd =
    isPopulatedString(spaceRoleSearchId) && isPopulatedString(userSearchId);

  return (
    <div data-face-id={id} className={cn(className, styleClasses)}>
      <WT013Client
        title={label || "Members"}
        spaceId={pointedTwinId ?? twinId}
        memberSearch={{
          searchId: spaceRoleUserSearchId,
          params: spaceRoleUserSearchParams,
        }}
        roleSearch={
          canConfigureAdd
            ? { searchId: spaceRoleSearchId!, params: spaceRoleSearchParams }
            : undefined
        }
        userSearch={
          canConfigureAdd
            ? { searchId: userSearchId!, params: userSearchParams }
            : undefined
        }
        // To be gated by the pointed twin's SPACE_ROLE_MEMBER_MANAGE action
        // once the backend has it (a separate ticket); until then the button
        // shows and the server checks SPACE_ROLE_MANAGE on submit.
        canManage
      />
    </div>
  );
}
