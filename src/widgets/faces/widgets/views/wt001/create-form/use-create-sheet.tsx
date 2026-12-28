"use client";

import { useMemo } from "react";
import { FieldValues, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { useCreateTwin } from "@/entities/twin";

import type { TwinsTableCreateSheet } from "../../../../../tables";
import {
  CREATE_FORM_PICKER_NAME,
  WT001CreateSheetFields,
  createFormResolver,
} from "./create-form-fields";
import {
  GROUP_HEAD_NAME,
  WT001CreateFormModel,
  buildCreateTwinBody,
  createFieldName,
  createFormDefaults,
  findHeadField,
} from "./model";

/**
 * The create sheet of a WT001 table, built from its create forms: one form, or
 * a picker over several, each with its fields, presets and chain forms.
 * Undefined when the widget has no create form — then there is no create UI.
 */
export function useWT001CreateSheet(
  forms: WT001CreateFormModel[]
): TwinsTableCreateSheet | undefined {
  const { createTwin } = useCreateTwin();

  const defaultValues = useMemo<FieldValues>(
    () =>
      // Field keys are row ids, unique across forms: every form's presets
      // can sit side by side, whichever form gets picked.
      Object.assign(
        { [CREATE_FORM_PICKER_NAME]: forms[0] ? [forms[0]] : [] },
        ...forms.map(createFormDefaults)
      ),
    [forms]
  );

  const pickForm = (values: Record<string, unknown>) => {
    const picked = values[CREATE_FORM_PICKER_NAME];
    const id = Array.isArray(picked)
      ? (picked[0] as WT001CreateFormModel | undefined)?.id
      : undefined;
    return forms.find((form) => form.id === id) ?? forms[0];
  };

  const form = useForm<FieldValues>({
    defaultValues,
    resolver: createFormResolver(pickForm),
  });

  const picked = useWatch({
    control: form.control,
    name: CREATE_FORM_PICKER_NAME,
  });
  const selectedFormId = Array.isArray(picked)
    ? (picked[0] as WT001CreateFormModel | undefined)?.id
    : undefined;

  if (forms.length === 0) return undefined;

  const selectedForm =
    forms.find((form) => form.id === selectedFormId) ?? forms[0];

  return {
    form,
    // The form is picked from "+" before the sheet opens: the sheet is titled
    // after it.
    title: selectedForm?.label,
    variants:
      forms.length > 1
        ? forms.map((form) => ({
            key: form.id,
            label: form.label,
            values: { [CREATE_FORM_PICKER_NAME]: [form] },
            // Only a form with a head row can create under a group's head.
            inGroups: findHeadField(form) !== undefined,
          }))
        : undefined,
    renderFields: () => (
      <WT001CreateSheetFields
        forms={forms}
        control={form.control}
        selectedFormId={selectedFormId}
      />
    ),
    onSubmit: async (values) => {
      const selected = pickForm(values);
      if (!selected) return;

      await createTwin({ body: buildCreateTwinBody(selected, values) });
      toast.success(`${selected.label}: created successfully`);
    },
    // Only forms with a head row can create under a group's head; their head
    // inputs show that twin too.
    valuesForHead: (headTwinId) => {
      const headFields = forms
        .map(findHeadField)
        .filter((field) => field !== undefined);
      if (headFields.length === 0) return undefined;

      return Object.fromEntries([
        [GROUP_HEAD_NAME, headTwinId],
        ...headFields.map((field) => [createFieldName(field), headTwinId]),
      ]);
    },
  };
}
