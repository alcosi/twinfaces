"use client";

import { ReactNode, createContext, useContext, useMemo } from "react";
import {
  Control,
  FieldValues,
  Resolver,
  useFormContext,
} from "react-hook-form";

import {
  AutoFormComplexComboboxValueInfo,
  AutoFormValueInfo,
  AutoFormValueType,
} from "@/components/auto-field";
import {
  CascadeCreateButton,
  ComplexComboboxFormItem,
} from "@/components/complex-combobox";
import {
  ComboboxFormField,
  ComboboxFormItem,
  RequiredFieldsGate,
} from "@/components/form-fields";
import {
  CascadeCreateDefinition,
  scopeCreateKey,
  useSidePanelsContext,
} from "@/components/side-panels";

import { useCreateTwin, useValidHeadsSelectAdapter } from "@/entities/twin";
import { isPopulatedString } from "@/shared/libs";
import { FormField } from "@/shared/ui";

import { TwinFieldFormField } from "../../../../../form-fields";
import { WT001Filter, useWT001Filters } from "../use-wt001-filters";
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
        {!readOnly && hasConfiguredPicker(field) ? (
          <ConfiguredPickerField
            name={name}
            field={field}
            twinClassId={form.twinClassId}
            control={control}
          />
        ) : !readOnly && isHeadField(field) ? (
          <ValidHeadField
            name={name}
            field={field}
            twinClassId={form.twinClassId}
            control={control}
            actions={
              field.chainForm ? (
                <ChainCreateButton
                  name={name}
                  field={field}
                  chainForm={field.chainForm}
                />
              ) : undefined
            }
          />
        ) : (
          <TwinFieldFormField
            name={name}
            control={control}
            label={field.label}
            descriptor={field.field?.descriptor ?? fallbackDescriptor(field)}
            twinClassId={form.twinClassId}
            // Required read-only fields stay visible in "required only" mode,
            // or a form whose required inputs are all locked would open empty.
            required={field.required}
            // "+" next to the picker, as in the admin area: the twin it
            // creates is put into this field.
            actions={
              field.chainForm && !readOnly ? (
                <ChainCreateButton
                  name={name}
                  field={field}
                  chainForm={field.chainForm}
                />
              ) : undefined
            }
          />
        )}
      </fieldset>
    </div>
  );
}

// Base fields the backend sends without a descriptor, by field id.
const BASE_FIELD_DESCRIPTORS: Record<string, { fieldType: string }> = {
  // twin.headTwinId: a twin picker (read-only here; an input is a
  // `ValidHeadField`).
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

  const key = scopeCreateKey(panels.path, name);

  return (
    <CascadeCreateButton
      pressed={panels.openKeys.includes(key)}
      label={chainForm.label}
      onClick={() =>
        panels.openCascadeCreate(key, {
          config: { definition: getChainDefinition(chainForm) },
          label: field.label,
          onCreated: handleCreated,
        })
      }
    />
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

/**
 * The search params of the table's configured searches (`twinId` = the twin the
 * widget points to, …), which the pickers of its create forms run as well.
 */
export const WT001SearchParamsContext = createContext<
  Record<string, string> | undefined
>(undefined);

/**
 * A field whose drop-down comes from a configured search. Without one the
 * field's own list is used — the class's valid heads, a link's valid twins —
 * which a filter form can't narrow (they take no `narrow`), so its panel is
 * left out.
 */
function hasConfiguredPicker(field: WT001CreateFormFieldModel) {
  if (isPopulatedString(field.searchId)) return true;

  if (field.chainFilters?.length) {
    console.warn(
      `[WT001] create form field "${field.label}" has a filter form but no search to narrow; the panel is left out`
    );
  }
  return false;
}

const BASE_HEAD_FIELD_ID = "00000000-0000-0000-0011-000000000009";

function isHeadField(field: WT001CreateFormFieldModel) {
  return field.twinClassFieldId === BASE_HEAD_FIELD_ID;
}

/**
 * Head without a configured search: the twins the class accepts as a head
 * (`valid_heads`), page by page.
 */
function ValidHeadField({
  name,
  field,
  twinClassId,
  control,
  actions,
}: {
  name: string;
  field: WT001CreateFormFieldModel;
  twinClassId: string;
  control: Control<FieldValues>;
  actions?: ReactNode;
}) {
  const adapter = useValidHeadsSelectAdapter({ twinClassId });

  return (
    <RequiredFieldsGate required={field.required}>
      <FormField
        control={control}
        name={name}
        render={({ field: formField }) => (
          <ComboboxFormItem
            {...adapter}
            label={field.label}
            fieldValue={formField.value}
            onSelect={(twins) =>
              formField.onChange(joinItemIds(twins, adapter))
            }
            required={field.required}
            inForm
            actions={actions}
          />
        )}
      />
    </RequiredFieldsGate>
  );
}

/**
 * A picker fed by the field's configured search, with the panel of its filter
 * form (`chainFilterForm`) narrowing the options — built the way the table's
 * filters are. The value stays the string the create call takes: an id, or
 * comma-separated ids for a multi field.
 */
function ConfiguredPickerField({
  name,
  field,
  twinClassId,
  control,
}: {
  name: string;
  field: WT001CreateFormFieldModel;
  twinClassId: string;
  control: Control<FieldValues>;
}) {
  const searchParams = useContext(WT001SearchParamsContext);
  const filters = useMemo<WT001Filter[]>(
    () => [
      {
        id: field.id,
        label: field.label,
        twinClassFieldId: field.twinClassFieldId,
        searchId: field.searchId,
        field: field.field,
        chainFilters: field.chainFilters,
      },
    ],
    [field]
  );
  const { filtersInfo } = useWT001Filters({ filters, searchParams });

  const info = useMemo(
    () => toPickerInfo(Object.values(filtersInfo)[0], field),
    [filtersInfo, field]
  );

  // Not a picker after all (a scalar field with a stray search id): the
  // regular input.
  if (!info) {
    return (
      <TwinFieldFormField
        name={name}
        control={control}
        label={field.label}
        descriptor={field.field?.descriptor ?? fallbackDescriptor(field)}
        twinClassId={twinClassId}
        required={field.required}
      />
    );
  }

  return (
    <RequiredFieldsGate required={field.required}>
      <FormField
        control={control}
        name={name}
        render={({ field: formField }) => (
          <ComplexComboboxFormItem
            info={info}
            value={formField.value}
            onChange={(items) =>
              formField.onChange(joinItemIds(items, info.adapter))
            }
            inForm
            required={field.required}
            filterKey={name}
          />
        )}
      />
    </RequiredFieldsGate>
  );
}

function toPickerInfo(
  info: AutoFormValueInfo | undefined,
  field: WT001CreateFormFieldModel
): AutoFormComplexComboboxValueInfo | undefined {
  if (
    info?.type !== AutoFormValueType.combobox &&
    info?.type !== AutoFormValueType.complexCombobox
  ) {
    return undefined;
  }

  const picker = info as Partial<AutoFormComplexComboboxValueInfo>;

  return {
    ...picker,
    type: AutoFormValueType.complexCombobox,
    // A plain picker carries its adapter spread in; a narrowed one names it.
    adapter:
      picker.adapter ??
      (info as unknown as AutoFormComplexComboboxValueInfo["adapter"]),
    extraFilters: picker.extraFilters ?? {},
    // The "+" of the combobox itself opens the chain create form.
    create: field.chainForm
      ? { definition: getChainDefinition(field.chainForm) }
      : undefined,
    // The table's filters pick several values; a create field takes as many as
    // its class field holds.
    multi: Boolean(
      (field.field?.descriptor as { multiple?: boolean } | undefined)?.multiple
    ),
  } as AutoFormComplexComboboxValueInfo;
}

function joinItemIds(
  items: unknown,
  adapter: { getItemKey?: (item: never) => string }
): string {
  if (!Array.isArray(items)) return "";

  return items
    .map((item) => {
      if (typeof item === "string") return item;
      const keyed = adapter.getItemKey?.(item as never);
      if (isPopulatedString(keyed)) return keyed;
      const { id, userId } = (item ?? {}) as { id?: string; userId?: string };
      return id ?? userId ?? "";
    })
    .filter(isPopulatedString)
    .join(",");
}
