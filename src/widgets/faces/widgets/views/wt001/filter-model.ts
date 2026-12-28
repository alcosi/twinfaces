import type {
  FaceWT001FilterForm,
  FaceWT001FilterFormField,
} from "@/entities/face";
import type { TwinClassField } from "@/entities/twin-class-field";
// The constants module, not the barrel: this runs on the server as well.
import { TWIN_SELF_FIELD_ID_TO_KEY_MAP } from "@/entities/twin/libs/constants";

import type { WT001Filter } from "./use-wt001-filters";

/**
 * The filter panel: the fields of the top-level filter forms, form by form.
 * A chain form comes nested in the link field it narrows.
 */
export function toFilters(
  forms: FaceWT001FilterForm[] | undefined,
  fieldMap: Record<string, unknown>
): WT001Filter[] {
  return byOrder(forms).flatMap((form) => toFormFilters(form, fieldMap));
}

export function toFormFilters(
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
    searchParams: filter.searchParams,
    field,
    chainFilters: filter.chainFilterForm
      ? toFormFilters(filter.chainFilterForm, fieldMap)
      : undefined,
  };
}

function isSelfField(fieldId: string) {
  return fieldId in TWIN_SELF_FIELD_ID_TO_KEY_MAP;
}

function byOrder<T extends { order?: number }>(items?: T[]): T[] {
  return (items ?? []).toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
