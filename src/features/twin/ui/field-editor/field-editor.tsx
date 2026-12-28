"use client";

import { useRouter } from "next/navigation";
import { ReactNode } from "react";
import { toast } from "sonner";
import { ZodType, z } from "zod";

import { AutoFormValueType } from "@/components/auto-field";

import {
  TWIN_SELF_FIELD_KEYS,
  TwinSelfFieldId,
  TwinSelfFieldKey,
  useTwinUpdate,
} from "@/entities/twin";
import { Twin, TwinUpdateRq, hydrateTwinFromMap } from "@/entities/twin/server";
import { TwinFieldUI, stringifyTwinFieldValue } from "@/entities/twinField";
import { RelatedObjects } from "@/shared/api";
import { cn, isPopulatedString } from "@/shared/libs";

import { InPlaceEdit } from "../../../inPlaceEdit";
import { SELF_FIELD_MAP } from "./constants";
import { InheritedFieldPreview } from "./inherited-field-preview";

export type TwinFieldEditorProps = {
  id: string;
  twinId: string;
  twin: Twin;
  label?: ReactNode;
  field: TwinFieldUI;
  schema?: ZodType;
  relatedObjects?: RelatedObjects;
  onSuccess?: () => void;
  className?: string;
  disabled?: boolean;
  editable?: boolean;
  /**
   * How to render the value (TWINS-987): a face config string, read together
   * with the field type. Absent or unknown: the type's default rendering.
   */
  displayMode?: string;
  /** Overrides the route-based edit permission of the in-place editor. */
  canUpdate?: boolean;
  /** Table-cell editor: the buttons float, the row keeps its height. */
  compact?: boolean;
  /** Shown, muted, in place of an empty editable value (e.g. "Add date"). */
  placeholder?: string;
};

export function TwinFieldEditor({
  id,
  twinId,
  twin,
  label,
  field,
  schema,
  relatedObjects,
  onSuccess,
  className,
  disabled,
  editable = false,
  displayMode,
  canUpdate,
  compact,
  placeholder,
}: TwinFieldEditorProps) {
  const { updateTwin } = useTwinUpdate();
  const router = useRouter();

  const selfFieldRenderPreview =
    SELF_FIELD_MAP[field.id as TwinSelfFieldId]?.renderPreview;
  const staticFieldClassName =
    SELF_FIELD_MAP[field.id as TwinSelfFieldId]?.className;

  const hydratedTwin = hydrateTwinFromMap(twin, relatedObjects);

  const shouldRenderPreview =
    !editable ||
    !field.descriptor ||
    field.descriptor.fieldType === "booleanV1";

  function renderPreview() {
    if (placeholder && isEmptyFieldValue(field.value)) {
      return (
        <span className="text-muted-foreground truncate">{placeholder}</span>
      );
    }

    if (selfFieldRenderPreview) {
      return selfFieldRenderPreview(hydratedTwin, { disabled, displayMode });
    }

    return (
      <InheritedFieldPreview
        field={field}
        disabled={disabled}
        editable={editable}
        displayMode={displayMode}
        onChange={handleOnSubmit}
      />
    );
  }

  async function handleOnSubmit(value: string) {
    const body: Omit<TwinUpdateRq, "twinId"> = TWIN_SELF_FIELD_KEYS.includes(
      field.key as TwinSelfFieldKey
    )
      ? { [field.key]: value }
      : { fields: { [field.key]: value } };

    try {
      await updateTwin({ id: twinId, body });
      toast.success("Twin was updated successfully!");
      onSuccess?.() || router.refresh();
    } catch {
      toast.error("Failed to update twin!");
    }
  }

  const fieldValue = stringifyTwinFieldValue(field.value);

  return (
    <div>
      {label &&
        (isPopulatedString(label) ? (
          <label className="text-sm font-bold">{label}</label>
        ) : (
          label
        ))}

      {shouldRenderPreview ? (
        renderPreview()
      ) : (
        <InPlaceEdit
          id={id}
          value={fieldValue}
          valueInfo={{
            type: AutoFormValueType.twinField,
            label: undefined,
            descriptor: field.descriptor,
            twinId,
          }}
          renderPreview={renderPreview}
          schema={schema ?? z.string().min(1)}
          onSubmit={handleOnSubmit}
          canUpdate={canUpdate}
          compact={compact}
          className={cn(className, staticFieldClassName)}
        />
      )}
    </div>
  );
}

function isEmptyFieldValue(value: TwinFieldUI["value"]) {
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "string") return value.trim() === "";
  return value == null;
}
