"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Pencil, X } from "lucide-react";
import { ReactNode, useContext, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { AutoField, AutoFormValueInfo } from "@/components/auto-field";

import { cn, isFalsy, usePermissionsAccess } from "@/shared/libs";
import { Form } from "@/shared/ui";
import { Button } from "@/shared/ui/button";
import { LoadingSpinner } from "@/shared/ui/loading";

import { InPlaceEditContext } from "./in-place-edit-context";

export interface InPlaceEditProps<T = unknown> {
  id: string;
  value: T;
  renderPreview?: (value: T) => ReactNode;
  valueInfo: AutoFormValueInfo;
  onSubmit: (value: T) => Promise<void>;
  schema?: z.ZodType<any, any>;
  className?: string;
  canUpdate?: boolean;
  /**
   * For tight spots such as table cells: the cancel/confirm buttons float
   * under the field instead of taking a line of their own, so the row keeps
   * its height while the value is edited.
   */
  compact?: boolean;
}

export function InPlaceEdit<T>({
  id,
  value,
  renderPreview,
  valueInfo,
  onSubmit,
  schema,
  className,
  canUpdate: canUpdateProp,
  compact = false,
}: InPlaceEditProps<T>) {
  const context = useContext(InPlaceEditContext);
  const { canForCurrentRoute } = usePermissionsAccess();
  const [isEdited, setIsEdited] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const canUpdate = canUpdateProp ?? canForCurrentRoute("UPDATE");
  const form = useForm({
    defaultValues: {
      value: value,
    },
    resolver: schema ? zodResolver(z.object({ value: schema })) : undefined,
  });

  useEffect(() => {
    if (context && context.current !== id) {
      setIsEdited(false);
    }
  }, [context, id, setIsEdited]);

  useEffect(() => {
    const handleEsc = (event: any) => {
      if (event.key === "Escape") {
        handleCancel();
      }
    };
    window.addEventListener("keydown", handleEsc);

    return () => {
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  function handleEdit() {
    if (!canUpdate) return;
    setIsEdited(true);
    if (context) {
      context.setCurrent(id);
    }
  }

  function handleConfirm(values: { value: T }) {
    setIsLoading(true);
    return onSubmit(values.value)
      .then(() => {
        setIsEdited(false);
      })
      .catch((e) => {
        toast.error(e.message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }

  function handleCancel() {
    setIsEdited(false);
    form.reset(undefined, { keepDefaultValues: true });
  }

  if (isFalsy(isEdited) || !canUpdate) {
    return (
      <div
        onClick={canUpdate ? handleEdit : undefined}
        title={canUpdate ? undefined : "Not editable"}
        className={cn(
          // One look for every in-field editor (Figma, WT011): the value at
          // rest; on hover an editable field gets an outline, a fill and a
          // pencil, a read-only one a "not allowed" cursor.
          "group/in-place relative flex min-h-[26px] flex-row items-center rounded-lg border border-transparent px-2.5 text-sm transition-colors",
          canUpdate
            ? "hover:border-brand-soft hover:bg-sidebar cursor-pointer pr-8"
            : "cursor-not-allowed",
          // In a table, hovering the row outlines all of its editable cells,
          // so what can be edited shows before the pointer finds it.
          compact && canUpdate && "group-hover:border-brand-soft",
          // A link chip brings its own border and padding: without the inset
          // its edge lines up with the label and the cells above and below.
          "has-[[data-resource-link-outlined]]:pl-0",
          className
        )}
      >
        {renderPreview ? (
          renderPreview(value)
        ) : (
          <>
            {(value as ReactNode) || (
              <div className="text-muted-foreground font-light italic">
                None
              </div>
            )}
          </>
        )}

        {canUpdate && (
          <Pencil
            aria-hidden
            className="text-brand-500 pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 opacity-0 transition-opacity group-hover/in-place:opacity-100"
          />
        )}
      </div>
    );
  }

  return (
    // TODO: inner form does not allow using html-validations
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleConfirm)}
        onAbort={handleCancel}
        className={cn(
          "flex w-full min-w-full flex-col gap-1",
          compact && "relative",
          // The field being edited is outlined in the brand colour.
          "[&_:is(input,textarea,[role=combobox])]:border-brand-500"
        )}
      >
        <AutoField
          info={valueInfo}
          name="value"
          control={form.control}
          autoFocus
          // TODO auto cancel edit on lost focus/on closed for popups
        />

        {/* Cancel and confirm sit under the field's right end. */}
        <div
          className={cn(
            "flex w-full justify-end gap-[3px]",
            compact && "absolute top-full right-0 z-30 mt-1 w-auto"
          )}
        >
          <Button
            type="reset"
            variant="outline"
            size="iconSm"
            onClick={handleCancel}
            className="border-brand-soft text-muted-foreground size-8 rounded-lg shadow-xs [&_svg]:size-4"
          >
            <X />
          </Button>
          <Button
            type="submit"
            variant="outline"
            size="iconSm"
            onClick={form.handleSubmit(handleConfirm)}
            className="border-brand-soft text-brand-500 size-8 rounded-lg shadow-xs [&_svg]:size-4"
          >
            {isLoading ? <LoadingSpinner /> : <Check />}
          </Button>
        </div>
      </form>
    </Form>
  );
}
