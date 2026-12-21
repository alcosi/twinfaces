"use client";

import { Plus } from "lucide-react";
import {
  Control,
  FieldValues,
  Resolver,
  useFormContext,
} from "react-hook-form";

import {
  ComboboxFormField,
  RequiredFieldsGate,
} from "@/components/form-fields";
import {
  CascadeCreateDefinition,
  scopeCreateKey,
  useSidePanelsContext,
} from "@/components/side-panels";

import { useCreateTwin } from "@/entities/twin";
import { isPopulatedString } from "@/shared/libs";
import { Button } from "@/shared/ui";

import { TwinFieldFormField } from "../../../../../form-fields";
import {
  WT001CreateFormFieldModel,
  WT001CreateFormModel,
  buildCreateTwinBody,
  createFieldName,
  createFormDefaults,
  findMissingCreateFields,
} from "./model";

/**
 * The inputs of one create form, in order. HIDDEN fields are not rendered;
 * TRANSIENT and IMMUTABLE ones show their preset, locked. A field with a chain
 * form gets "+ Create", which opens that form next to this one.
 */
export function WT001CreateFormFields({
  form,
  control,
}: {
  form: WT001CreateFormModel;
  control: Control<FieldValues>;
}) {
  return (
    <div className="space-y-6">
      {form.fields.map((field) =>
        field.mode === "HIDDEN" ? null : (
          <CreateFormField
            key={field.id}
            form={form}
            field={field}
            control={control}
          />
        )
      )}
    </div>
  );
}

function CreateFormField({
  form,
  field,
  control,
}: {
  form: WT001CreateFormModel;
  field: WT001CreateFormFieldModel;
  control: Control<FieldValues>;
}) {
  const readOnly = field.mode !== "EDITABLE";
  const name = createFieldName(field);

  return (
    <div className="space-y-2">
      {/* A disabled fieldset locks every input and picker button inside. */}
      <fieldset disabled={readOnly} className="contents">
        <TwinFieldFormField
          name={name}
          control={control}
          label={field.label}
          descriptor={field.field?.descriptor ?? fallbackDescriptor(field)}
          twinClassId={form.twinClassId}
          // Required read-only fields stay visible in "required only" mode, or
          // a form whose required inputs are all locked would open empty.
          required={field.required}
        />
      </fieldset>

      {field.chainForm && !readOnly && (
        // Shown and hidden together with its field: the twin it creates is
        // put into that field.
        <RequiredFieldsGate required={field.required}>
          <ChainCreateButton
            name={name}
            field={field}
            chainForm={field.chainForm}
          />
        </RequiredFieldsGate>
      )}
    </div>
  );
}

// Base fields the backend sends without a descriptor, by field id.
const BASE_FIELD_DESCRIPTORS: Record<string, { fieldType: string }> = {
  // twin.headTwinId: a twin picker.
  "00000000-0000-0000-0011-000000000009": { fieldType: "selectLinkV1" },
};

function fallbackDescriptor(field: WT001CreateFormFieldModel) {
  return BASE_FIELD_DESCRIPTORS[field.twinClassFieldId] as
    | NonNullable<TwinClassFieldDescriptor>
    | undefined;
}

type TwinClassFieldDescriptor = NonNullable<
  WT001CreateFormFieldModel["field"]
>["descriptor"];

/**
 * Opens the chain form in the panel stack of the create sheet; the twin it
 * creates is set as this field's value (added to it, for a multi field).
 */
function ChainCreateButton({
  name,
  field,
  chainForm,
}: {
  name: string;
  field: WT001CreateFormFieldModel;
  chainForm: WT001CreateFormModel;
}) {
  const panels = useSidePanelsContext();
  const { getValues, setValue } = useFormContext();

  if (!panels?.cascadeCreateEnabled) return null;

  const multiple = Boolean(
    (field.field?.descriptor as { multiple?: boolean } | undefined)?.multiple
  );

  function handleCreated(id?: string) {
    if (!isPopulatedString(id)) return;

    const current = getValues(name);
    const next =
      multiple && isPopulatedString(current) ? `${current},${id}` : id;
    setValue(name, next, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-brand-500 h-7 gap-1 px-2"
      onClick={() =>
        panels.openCascadeCreate(scopeCreateKey(panels.path, name), {
          config: { definition: getChainDefinition(chainForm) },
          label: field.label,
          onCreated: handleCreated,
        })
      }
    >
      <Plus className="size-4" />
      {chainForm.label}
    </Button>
  );
}

// The panel calls the definition's `useCreate` hook, so a form must map to the
// same definition on every render.
const chainDefinitions = new WeakMap<
  WT001CreateFormModel,
  CascadeCreateDefinition
>();

function getChainDefinition(form: WT001CreateFormModel) {
  let definition = chainDefinitions.get(form);

  if (!definition) {
    definition = {
      title: form.label,
      resolver: createFormResolver(() => form),
      defaultValues: createFormDefaults(form),
      useCreate: () => {
        const { createTwin } = useCreateTwin();
        return async (values: Record<string, unknown>) => {
          const response = await createTwin({
            body: buildCreateTwinBody(form, values),
          });
          return response.twinId ?? response.twin?.id;
        };
      },
      FormFields: ({ control }) => (
        <WT001CreateFormFields form={form} control={control} />
      ),
    };
    chainDefinitions.set(form, definition);
  }

  return definition;
}

/** Fails the required inputs of the form `pickForm` returns for the values. */
export function createFormResolver(
  pickForm: (
    values: Record<string, unknown>
  ) => WT001CreateFormModel | undefined
): Resolver<FieldValues> {
  return async (values) => {
    const form = pickForm(values);
    const missing = form ? findMissingCreateFields(form, values) : {};

    if (Object.keys(missing).length === 0) return { values, errors: {} };

    return {
      values: {},
      errors: Object.fromEntries(
        Object.entries(missing).map(([name, message]) => [
          name,
          { type: "required", message },
        ])
      ),
    };
  };
}

/** Root sheet: picks one of the table's forms (when there are several). */
export function WT001CreateSheetFields({
  forms,
  control,
  selectedFormId,
}: {
  forms: WT001CreateFormModel[];
  control: Control<FieldValues>;
  selectedFormId?: string;
}) {
  const selected = forms.find((form) => form.id === selectedFormId) ?? forms[0];

  return (
    <div className="space-y-8">
      {forms.length > 1 && (
        <ComboboxFormField
          control={control}
          name={CREATE_FORM_PICKER_NAME}
          label="Form"
          getItems={async () => forms}
          getById={async (id) => forms.find((form) => form.id === id)}
          renderItem={(form) => form.label}
          required
        />
      )}

      {selected && (
        <WT001CreateFormFields
          key={selected.id}
          form={selected}
          control={control}
        />
      )}
    </div>
  );
}

/** Form-state key of the form picker; holds the picked form (combobox list). */
export const CREATE_FORM_PICKER_NAME = "__createForm";
