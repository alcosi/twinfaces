"use client";

import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { CSSProperties, Fragment, ReactNode, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import {
  TWIN_SELF_FIELD_KEYS,
  TwinSelfFieldKey,
  useTwinUpdate,
} from "@/entities/twin";
import { Twin, TwinUpdateRq } from "@/entities/twin/server";
import { TwinFieldUI, stringifyTwinFieldValue } from "@/entities/twinField";
import { TwinFieldEditor } from "@/features/twin/ui/field-editor";
import { RelatedObjects } from "@/shared/api";
import { cn, isPopulatedString } from "@/shared/libs";
import { Button } from "@/shared/ui";

import { TwinFieldFormField } from "../../../../form-fields";

export type WT011ClientField = {
  id: string;
  label: string;
  required: boolean;
  widthWeight?: number;
  styleClasses?: string[];
  /** How to render the value (TWINS-987), read with the field type. */
  displayMode?: string;
  /** Missing when the field could not be resolved on the twin. */
  field?: TwinFieldUI;
  editable: boolean;
};

export type WT011ClientRow = {
  id: string;
  allowWrap: boolean;
  styleClasses?: string[];
  fields: WT011ClientField[];
};

export type WT011ClientSection = {
  id: string;
  label?: string;
  styleClasses?: string[];
  rows: WT011ClientRow[];
};

export type WT011ClientColumn = {
  id: string;
  widthWeight?: number;
  /** Position when the columns stack vertically on a narrow container. */
  stackOrder: number;
  styleClasses?: string[];
  sections: WT011ClientSection[];
};

type Props = {
  title?: string;
  submitLabel: string;
  cancelLabel: string;
  twinId: string;
  twin: Twin;
  relatedObjects?: RelatedObjects;
  canEdit: boolean;
  columns: WT011ClientColumn[];
};

type Mode = "view" | "edit";
type FormValues = Record<string, string>;

/**
 * The narrowest a field may get in a wrapping row. Fields start from a zero
 * basis and share the line by weight; a row wraps only when a field would
 * drop below this width, not when the weighted widths stop fitting.
 */
const FIELD_MIN_WIDTH_REM = 10;

export function WT011Client({
  title,
  submitLabel,
  cancelLabel,
  twinId,
  twin,
  relatedObjects,
  canEdit,
  columns,
}: Props) {
  const router = useRouter();
  const { updateTwin, loading } = useTwinUpdate();
  const [mode, setMode] = useState<Mode>("view");

  const editableFields = columns.flatMap((column) =>
    column.sections.flatMap((section) =>
      section.rows.flatMap((row) =>
        row.fields.filter((item) => item.editable && item.field)
      )
    )
  );

  const showEditButton = canEdit && editableFields.length > 0;

  const initialValues: FormValues = Object.fromEntries(
    editableFields.map((item) => [
      formName(item),
      stringifyTwinFieldValue(item.field!.value),
    ])
  );

  const form = useForm<FormValues>({ defaultValues: initialValues });

  function startEdit() {
    form.reset(initialValues);
    setMode("edit");
  }

  function cancelEdit() {
    form.reset(initialValues);
    setMode("view");
  }

  async function submit(values: FormValues) {
    const missing = editableFields.filter(
      (item) => item.required && !isPopulatedString(values[formName(item)])
    );

    if (missing.length > 0) {
      missing.forEach((item) =>
        form.setError(formName(item), { message: "Required" })
      );
      return;
    }

    const body: Omit<TwinUpdateRq, "twinId"> = {};
    const fields: Record<string, string> = {};

    for (const item of editableFields) {
      const name = formName(item);
      const value = values[name] ?? "";
      if (value === initialValues[name]) continue;

      const key = item.field!.key;
      if (TWIN_SELF_FIELD_KEYS.includes(key as TwinSelfFieldKey)) {
        (body as Record<string, string>)[key] = value;
      } else {
        fields[key] = value;
      }
    }

    if (Object.keys(fields).length > 0) body.fields = fields;

    if (Object.keys(body).length === 0) {
      setMode("view");
      return;
    }

    try {
      await updateTwin({ id: twinId, body });
      toast.success("Twin was updated successfully!");
      setMode("view");
      router.refresh();
    } catch {
      toast.error("Failed to update twin!");
    }
  }

  function renderField(item: WT011ClientField) {
    if (!item.field) {
      return (
        <div className="text-destructive text-sm">Field failed to load.</div>
      );
    }

    if (mode === "edit" && item.editable) {
      return (
        <TwinFieldFormField
          name={formName(item)}
          control={form.control}
          label={item.label}
          required={item.required}
          descriptor={item.field.descriptor}
          twinId={twinId}
        />
      );
    }

    const inlineEditable = mode === "view" && item.editable;
    const isEmpty =
      stringifyTwinFieldValue(item.field.value) === "" &&
      item.field.descriptor?.fieldType !== "booleanV1";

    // A read-only empty field shows a dash so the label is not left hanging.
    if (isEmpty && !inlineEditable) {
      return (
        <div className="flex flex-col gap-1">
          <FieldLabel>{item.label}</FieldLabel>
          <div className="text-foreground text-base leading-[22px]">—</div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-1">
        <FieldLabel>{item.label}</FieldLabel>
        <div className="text-foreground text-sm leading-[22px]">
          <TwinFieldEditor
            id={item.id}
            twinId={twinId}
            twin={twin}
            relatedObjects={relatedObjects}
            field={item.field}
            displayMode={item.displayMode}
            // In view mode editable fields are edited one by one in place; in
            // edit mode the form owns them, the rest stay display-only.
            editable={inlineEditable}
          />
        </div>
      </div>
    );
  }

  const layout = (
    // The layout adapts to the widget's own width, not the viewport: a form
    // placed in a narrow page column stacks like it would on a phone.
    <div className="@container">
      <div className="flex flex-col gap-5 @3xl:flex-row @3xl:items-start">
        {columns.map((column) => (
          <div
            key={column.id}
            data-face-column-id={column.id}
            style={
              {
                "--wt011-stack-order": column.stackOrder,
                flexGrow: positiveWeight(column.widthWeight),
              } as CSSProperties
            }
            className={cn(
              "flex min-w-0 flex-col gap-[18px]",
              "order-[var(--wt011-stack-order)] @3xl:order-none @3xl:basis-0",
              column.styleClasses
            )}
          >
            {column.sections.map((section) => (
              // A card: a tinted header, then the rows split by full-width
              // hairlines.
              <section
                key={section.id}
                data-face-section-id={section.id}
                className={cn(
                  "border-border bg-background flex flex-col gap-2 overflow-hidden rounded-[9px] border pb-2",
                  !section.label && "pt-2",
                  section.styleClasses
                )}
              >
                {section.label && (
                  <div className="bg-brand-soft flex h-9 shrink-0 items-center pr-3 pl-4">
                    <h3 className="text-brand-500 truncate text-sm font-medium">
                      {section.label}
                    </h3>
                  </div>
                )}
                {section.rows.map((row, rowIndex) => (
                  <Fragment key={row.id}>
                    {rowIndex > 0 && (
                      <div aria-hidden className="bg-border h-px shrink-0" />
                    )}
                    <div
                      data-face-row-id={row.id}
                      className={cn(
                        "flex gap-4 px-4",
                        row.allowWrap ? "flex-wrap" : "flex-nowrap",
                        row.styleClasses
                      )}
                    >
                      {row.fields.map((item) => (
                        <div
                          key={item.id}
                          data-face-field-id={item.id}
                          style={fieldStyle(item, row.allowWrap)}
                          className={cn("min-w-0", item.styleClasses)}
                        >
                          {renderField(item)}
                        </div>
                      ))}
                    </div>
                  </Fragment>
                ))}
              </section>
            ))}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 pt-4 pb-6">
      {(title || showEditButton) && (
        // Fixed height: the header keeps its place when the Edit button hides
        // in edit mode, so the form below does not jump.
        <div className="flex min-h-9 items-center justify-between gap-2">
          {title ? (
            <h2 className="text-lg font-semibold">{title}</h2>
          ) : (
            <span />
          )}
          {showEditButton && mode === "view" && (
            <Button
              variant="outline"
              className="text-muted-foreground h-[38px] gap-[7px] rounded-lg px-[13px] font-normal [&_svg]:size-[18px]"
              onClick={startEdit}
            >
              <Pencil />
              Edit
            </Button>
          )}
        </div>
      )}

      {mode === "edit" ? (
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
            {layout}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={cancelEdit}
                disabled={loading}
              >
                {cancelLabel}
              </Button>
              <Button type="submit" loading={loading}>
                {submitLabel}
              </Button>
            </div>
          </form>
        </FormProvider>
      ) : (
        layout
      )}
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-muted-foreground text-sm leading-5">{children}</div>
  );
}

// A layout field id never contains dots, so it is safe as a form path; the
// prefix keeps ids that start with a digit from being read as array indexes.
function formName(item: WT011ClientField) {
  return `field_${item.id}`;
}

function positiveWeight(weight?: number) {
  return weight && weight > 0 ? weight : 1;
}

function fieldStyle(item: WT011ClientField, allowWrap: boolean): CSSProperties {
  const flex = `${positiveWeight(item.widthWeight)} 1 0%`;

  return allowWrap ? { flex, minWidth: `${FIELD_MIN_WIDTH_REM}rem` } : { flex };
}
