import {
  FaceWT001,
  FaceWT001FilterForm,
  FaceWT001FilterFormField,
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
import { toCreateForms } from "./create-form/model";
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
      filterForms,
      groupings,
      defaultViewMode,
      createForms,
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

  // Create UI is there only when the widget has create forms (they replaced
  // `showCreateButton`; `modalFaceId` no longer drives creation).
  const createFormModels = toCreateForms(
    createForms,
    fieldMap,
    (relatedObjects?.twinClassMap ?? {}) as Record<
      string,
      { name?: string; key?: string } | undefined
    >
  );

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
        isPopulatedArray(filterForms)
          ? toFilters(filterForms, fieldMap)
          : undefined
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
      defaultViewMode={defaultViewMode}
      createForms={createFormModels}
      isAdmin={isAdmin}
      searchId={searchId}
      // Configured searches take the twin the widget points to as their
      // `twinId` param (same as WT008); an explicit config value wins.
      searchParams={{ twinId: pointedTwinId ?? twinId, ...searchParams }}
    />
  );
}

/**
 * The filter panel: the fields of the top-level filter forms, form by form.
 * A chain form comes nested in the link field it narrows.
 */
function toFilters(
  forms: FaceWT001FilterForm[] | undefined,
  fieldMap: Record<string, unknown>
): WT001Filter[] {
  return byOrder(forms).flatMap((form) => toFormFilters(form, fieldMap));
}

function toFormFilters(
  form: FaceWT001FilterForm,
  fieldMap: Record<string, unknown>
): WT001Filter[] {
  return byOrder(form.fields).flatMap((field) => {
    const resolved = toFilter(field, fieldMap);
    return resolved ? [resolved] : [];
  });
}

/** One filter row, with its chain form (`chainFilterForm`, any depth). */
function toFilter(
  filter: FaceWT001FilterFormField,
  fieldMap: Record<string, unknown>
): WT001Filter | undefined {
  const fieldId = filter.twinClassFieldId;
  if (!fieldId) return undefined;

  const field = isSelfField(fieldId)
    ? undefined
    : (fieldMap[fieldId] as TwinClassField | undefined);

  return {
    id: filter.id ?? fieldId,
    label: filter.label || field?.name || field?.key || fieldId,
    twinClassFieldId: fieldId,
    searchId: filter.searchId,
    field,
    chainFilters: filter.chainFilterForm
      ? toFormFilters(filter.chainFilterForm, fieldMap)
      : undefined,
  };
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
