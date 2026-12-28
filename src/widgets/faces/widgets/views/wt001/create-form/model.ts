import type { FaceWT001CreateForm } from "@/entities/face";
import type { TwinClassField } from "@/entities/twin-class-field";
// The constants module, not the barrel: this runs on the server as well.
import { TWIN_SELF_FIELD_ID_TO_KEY_MAP } from "@/entities/twin/libs/constants";
import type { TwinSelfFieldId } from "@/entities/twin/libs/types";
import type { TwinCreateRq } from "@/entities/twin/server";
import { isPopulatedString } from "@/shared/libs";

import { toFormFilters } from "../filter-model";
import type { WT001Filter } from "../use-wt001-filters";

/**
 * How the create call treats a field (the effective mode: a field the user
 * may not edit arrives TRANSIENT whatever was configured).
 * - HIDDEN: not rendered, `presetValue` is sent as is;
 * - EDITABLE: an input prefilled with `presetValue`, the entered value is sent;
 * - TRANSIENT: read-only with `presetValue`, nothing is sent;
 * - IMMUTABLE: read-only (locked) with `presetValue`, which is sent as is.
 */
export type WT001CreateFieldMode =
  | "HIDDEN"
  | "EDITABLE"
  | "TRANSIENT"
  | "IMMUTABLE";

export type WT001CreateFormFieldModel = {
  id: string;
  twinClassFieldId: string;
  label: string;
  required: boolean;
  /** Same string format as twin field values (id / CSV of ids, ISO date, …). */
  presetValue?: string;
  mode: WT001CreateFieldMode;
  /** The class field behind it: its descriptor picks the input. */
  field?: TwinClassField;
  /** "+ create" on the field: the twin it creates becomes the field's value. */
  chainForm?: WT001CreateFormModel;
  /** Configured search that fills the field's drop-down. */
  searchId?: string;
  /** Its context, re-sent as `params` exactly as the config delivers it. */
  searchParams?: Record<string, string>;
  /**
   * The fields of the filter form bound to the field: the panel that narrows
   * its drop-down, as the table's filters do.
   */
  chainFilters?: WT001Filter[];
};

export type WT001CreateFormModel = {
  id: string;
  label: string;
  twinClassId: string;
  fields: WT001CreateFormFieldModel[];
};

/** The form-state key of a field; row ids are UUIDs, so they get a prefix. */
export function createFieldName(field: WT001CreateFormFieldModel) {
  return `f_${field.id}`;
}

/**
 * Form-state key of the twin whose group the create was started from (the
 * grouped view by head): it is sent as the head whatever the head row's mode.
 */
export const GROUP_HEAD_NAME = "__groupHeadTwinId";

/** The form's head row — the one on the base field `base_head`. */
export function findHeadField(form: WT001CreateFormModel) {
  return form.fields.find(
    (field) =>
      TWIN_SELF_FIELD_ID_TO_KEY_MAP[
        field.twinClassFieldId as TwinSelfFieldId
      ] === "headTwinId"
  );
}

/** Resolves the face config of the create forms against its related objects. */
export function toCreateForms(
  forms: FaceWT001CreateForm[] | undefined,
  fieldMap: Record<string, unknown>,
  classMap: Record<string, { name?: string; key?: string } | undefined>
): WT001CreateFormModel[] {
  return byOrder(forms).flatMap((form) => {
    const model = toCreateForm(form, fieldMap, classMap);
    return model ? [model] : [];
  });
}

function toCreateForm(
  form: FaceWT001CreateForm,
  fieldMap: Record<string, unknown>,
  classMap: Record<string, { name?: string; key?: string } | undefined>
): WT001CreateFormModel | undefined {
  if (!form.id || !form.twinClassId) return undefined;

  const twinClass = classMap[form.twinClassId];

  return {
    id: form.id,
    label: form.label || twinClass?.name || twinClass?.key || "Create",
    twinClassId: form.twinClassId,
    fields: byOrder(form.fields).flatMap((row) => {
      if (!row.id || !row.twinClassFieldId) return [];

      const field = fieldMap[row.twinClassFieldId] as
        | TwinClassField
        | undefined;

      return [
        {
          id: row.id,
          twinClassFieldId: row.twinClassFieldId,
          label: row.label || field?.name || field?.key || row.twinClassFieldId,
          required: Boolean(row.required),
          presetValue: row.presetValue,
          mode: row.mode ?? "EDITABLE",
          field,
          chainForm: row.chainCreateForm
            ? toCreateForm(row.chainCreateForm, fieldMap, classMap)
            : undefined,
          searchId: row.searchId,
          searchParams: row.searchParams,
          chainFilters: row.chainFilterForm
            ? toFormFilters(row.chainFilterForm, fieldMap)
            : undefined,
        },
      ];
    }),
  };
}

/** Form-state defaults: every field starts from its preset. */
export function createFormDefaults(
  form: WT001CreateFormModel
): Record<string, string> {
  return Object.fromEntries(
    form.fields.map((field) => [
      createFieldName(field),
      field.presetValue ?? "",
    ])
  );
}

/** Required inputs left empty, as error messages by form-state key. */
export function findMissingCreateFields(
  form: WT001CreateFormModel,
  values: Record<string, unknown>
): Record<string, string> {
  const missing: Record<string, string> = {};

  for (const field of form.fields) {
    // Only an input can be filled in; the rest carry their preset (or nothing).
    if (!field.required || field.mode !== "EDITABLE") continue;

    const name = createFieldName(field);
    if (!isPopulatedString(toValue(values[name]))) {
      missing[name] = `${field.label} is required`;
    }
  }

  return missing;
}

// The base fields the create call takes as its own properties.
const SELF_FIELD_TO_CREATE_KEY = {
  name: "name",
  description: "description",
  externalId: "externalId",
  assignerUserId: "assignerUserId",
  headTwinId: "headTwinId",
  flavorDataListOptionId: "flavorDataListOptionId",
} as const satisfies Partial<Record<string, keyof TwinCreateRq>>;

/**
 * The create call of a form: the class comes from the form, every field by its
 * mode (HIDDEN and IMMUTABLE send the preset, EDITABLE the entered value,
 * TRANSIENT nothing). Base fields go to their own properties — the head too,
 * as the `base_head` row — class fields to `fields` by their key.
 */
export function buildCreateTwinBody(
  form: WT001CreateFormModel,
  values: Record<string, unknown>
): TwinCreateRq {
  const body: TwinCreateRq = { classId: form.twinClassId };
  const fields: Record<string, string> = {};

  for (const field of form.fields) {
    const value = valueToSend(field, values[createFieldName(field)]);
    if (value === undefined) continue;

    const selfKey =
      TWIN_SELF_FIELD_ID_TO_KEY_MAP[field.twinClassFieldId as TwinSelfFieldId];

    if (selfKey) {
      const createKey =
        SELF_FIELD_TO_CREATE_KEY[
          selfKey as keyof typeof SELF_FIELD_TO_CREATE_KEY
        ];
      if (createKey) {
        body[createKey] = value;
      } else {
        console.warn(
          `[WT001] create form field "${field.label}" (${selfKey}) can't be set on create`
        );
      }
      continue;
    }

    fields[field.field?.key ?? field.twinClassFieldId] = value;
  }

  // Created from a head group: the group's twin is the head, in place of the
  // head row's preset — for a form that has a head row at all.
  const groupHead = toValue(values[GROUP_HEAD_NAME]);
  if (isPopulatedString(groupHead) && findHeadField(form)) {
    body.headTwinId = groupHead;
  }

  return Object.keys(fields).length ? { ...body, fields } : body;
}

function valueToSend(
  field: WT001CreateFormFieldModel,
  entered: unknown
): string | undefined {
  switch (field.mode) {
    case "TRANSIENT":
      return undefined;
    case "HIDDEN":
    case "IMMUTABLE":
      return isPopulatedString(field.presetValue)
        ? field.presetValue
        : undefined;
    case "EDITABLE": {
      const value = toValue(entered);
      return isPopulatedString(value) ? value : undefined;
    }
  }
}

function toValue(value: unknown): string | undefined {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return undefined;
}

function byOrder<T extends { order?: number }>(items?: T[]): T[] {
  return (items ?? []).toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
