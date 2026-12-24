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
          // One look for every in-field editor, editable or not, so the
          // fields line up: an outline and a fill. Hovering tells them apart —
          // a pencil on an editable field, a "not allowed" cursor otherwise.
          "group/in-place border-border bg-muted/40 relative flex min-h-10 flex-row items-center rounded-md border px-3 transition-colors",
          canUpdate
            ? "hover:border-brand-500/50 hover:bg-muted/70 cursor-pointer pr-9"
            : "cursor-not-allowed",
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
            className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 opacity-0 transition-opacity group-hover/in-place:opacity-100"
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
        className="flex w-full min-w-full flex-col space-y-1.5"
      >
        <AutoField
          info={valueInfo}
          name="value"
          control={form.control}
          autoFocus
          // TODO auto cancel edit on lost focus/on closed for popups
        />

        <div className="flex w-full space-x-1">
          <Button
            type="submit"
            variant="outline"
            size="iconSm"
            onClick={form.handleSubmit(handleConfirm)}
          >
            {isLoading ? <LoadingSpinner /> : <Check />}
          </Button>
          <Button
            type="reset"
            variant="outline"
            size="iconSm"
            onClick={handleCancel}
            className="shadow-md"
          >
            <X />
          </Button>
        </div>
      </form>
    </Form>
  );
}
