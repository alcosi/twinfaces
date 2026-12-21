import {
  FaceWT001,
  FaceWT001Filter,
  FaceWT001Grouping,
  fetchWT001Face,
} from "@/entities/face";
import { KEY_TO_ID_PERMISSION_MAP } from "@/entities/permission/server";
import { TwinClassField } from "@/entities/twin-class-field";
// The constants module, not the barrel: the barrel also carries client hooks.
import { TWIN_SELF_FIELD_ID_TO_KEY_MAP } from "@/entities/twin/libs/constants";
import { isAuthUserGranted } from "@/entities/user/server";
import { withRedirectOnUnauthorized } from "@/features/auth";
import { RelatedObjects } from "@/shared/api";
import { isPopulatedArray, isTruthy, safe } from "@/shared/libs";

import { StatusAlert } from "../../../components";
import { WidgetFaceProps } from "../../types";
import { fetchModalCreateData } from "../tc001/fetch-modal-create-data";
import type { WT001Filter } from "./use-wt001-filters";
import { WT001Client } from "./wt001-client";

export async function WT001({ widget, twinId }: WidgetFaceProps) {
  const isAdmin = await isAuthUserGranted({
    permission: KEY_TO_ID_PERMISSION_MAP.DOMAIN_MANAGE,
  });

  const wtResult = await safe(
    withRedirectOnUnauthorized(() =>
      fetchWT001Face(widget.widgetFaceId, twinId)
    )
  );

  if (!wtResult.ok) {
    return (
      <StatusAlert variant="error" message="Widget WT001 failed to load." />
    );
  }

  const {
    widget: {
      label,
      twinClassId,
      columns,
      filters,
      groupings,
      createForms,
      modalFaceId,
      searchId,
      searchParams,
      pointedTwinId,
    },
    relatedObjects,
  } = wtResult.data as {
    widget: FaceWT001;
    relatedObjects?: RelatedObjects;
  };

  const fieldMap = relatedObjects?.twinClassFieldMap ?? {};

  const modalFace = relatedObjects?.faceMap?.[modalFaceId!];
  const modalCreateData = isTruthy(modalFaceId)
    ? await fetchModalCreateData(modalFace!, pointedTwinId ?? twinId)
    : undefined;

  // The face may list the same field more than once; a duplicated column
  // breaks the table (duplicate React keys, cells rendered twice), so keep the
  // first occurrence per twinClassFieldId.
  const sortedEnabledColumns = byOrder(columns).filter(
    (col, index, all) =>
      !col.twinClassFieldId ||
      all.findIndex(
        (other) => other.twinClassFieldId === col.twinClassFieldId
      ) === index
  );

  if (Array.isArray(columns) && sortedEnabledColumns.length < columns.length) {
    console.warn(
      `[WT001] face ${widget.widgetFaceId} has duplicated columns; ` +
        `${columns.length - sortedEnabledColumns.length} dropped`
    );
  }

  // Class fields of the columns come with the face. The configured search may
  // return twins of several classes, so the (deprecated) `twinClassId` is only
  // a fallback for a face that did not send them.
  const columnFieldIds = sortedEnabledColumns
    .map((col) => col.twinClassFieldId)
    .filter((id): id is string => isTruthy(id) && !isSelfField(id));
  const columnFields = columnFieldIds
    .map((id) => fieldMap[id] as TwinClassField | undefined)
    .filter(isTruthy);
  const hasColumnFields = columnFields.length === columnFieldIds.length;

  return (
    <WT001Client
      title={label}
      baseTwinClassId={hasColumnFields ? undefined : twinClassId}
      twinClassFields={hasColumnFields ? columnFields : undefined}
      enabledColumns={sortedEnabledColumns}
      // A face the backend has not configured filters or groupings for yet
      // keeps the table's own: the filters derived from its columns, and every
      // field the table can group by.
      filters={
        isPopulatedArray(filters) ? toFilters(filters, fieldMap) : undefined
      }
      groupFields={
        isPopulatedArray(groupings)
          ? byOrder(groupings).flatMap((grouping) =>
              toGroupField(grouping, fieldMap)
            )
          : undefined
      }
      defaultGroupFieldIds={byOrder(groupings)
        .filter((grouping) => grouping.byDefault)
        .flatMap((grouping) => toGroupField(grouping, fieldMap))
        .map((grouping) => grouping.twinClassFieldId)}
      showCreateButton={Boolean(createForms?.length)}
      isAdmin={isAdmin}
      modalCreateData={modalCreateData}
      searchId={searchId}
      // Configured searches take the twin the widget points to as their
      // `twinId` param (same as WT008); an explicit config value wins.
      searchParams={{ twinId: pointedTwinId ?? twinId, ...searchParams }}
    />
  );
}

function toFilters(
  filters: FaceWT001Filter[] | undefined,
  fieldMap: Record<string, unknown>
): WT001Filter[] {
  return byOrder(filters).flatMap((filter) => {
    const fieldId = filter.twinClassFieldId;
    if (!fieldId) return [];

    const field = isSelfField(fieldId)
      ? undefined
      : (fieldMap[fieldId] as TwinClassField | undefined);

    return [
      {
        id: filter.id ?? fieldId,
        label: filter.label || field?.name || field?.key || fieldId,
        twinClassFieldId: fieldId,
        searchId: filter.searchId,
        field,
      },
    ];
  });
}

function toGroupField(
  grouping: FaceWT001Grouping,
  fieldMap: Record<string, unknown>
) {
  const fieldId = grouping.twinClassFieldId;
  if (!fieldId) return [];

  return [
    {
      twinClassFieldId: fieldId,
      label: grouping.label,
      field: isSelfField(fieldId)
        ? undefined
        : (fieldMap[fieldId] as TwinClassField | undefined),
    },
  ];
}

function isSelfField(fieldId: string) {
  return fieldId in TWIN_SELF_FIELD_ID_TO_KEY_MAP;
}

function byOrder<T extends { order?: number }>(items?: T[]): T[] {
  return (items ?? []).toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
