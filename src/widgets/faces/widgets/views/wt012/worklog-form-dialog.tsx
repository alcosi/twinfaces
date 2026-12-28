"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  ComboboxFormField,
  TextAreaFormField,
  TextFormField,
} from "@/components/form-fields";

import { useUserConfiguredSelectAdapterFactory } from "@/entities/user";
import {
  Worklog_DETAILED,
  formatWorklogMinutes,
  getTodayDateValue,
  parseWorklogDuration,
  useWorklogMutations,
} from "@/entities/worklog";
import { OPTIONAL_FIRST_ID_EXTRACTOR } from "@/shared/libs";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
} from "@/shared/ui";

const WORKLOG_FORM_SCHEMA = z.object({
  duration: z
    .string()
    .refine((value) => parseWorklogDuration(value) !== undefined, {
      message: "Enter the time spent, e.g. 1h 30m, 45m or 90",
    }),
  loggedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  description: z.string().optional(),
  userId: OPTIONAL_FIRST_ID_EXTRACTOR,
});

type WorklogFormInput = z.input<typeof WORKLOG_FORM_SCHEMA>;
type WorklogFormValues = z.output<typeof WORKLOG_FORM_SCHEMA>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The entry to edit; a new entry is logged when absent. */
  worklog?: Worklog_DETAILED;
  twinId: string;
  /** Shows the "for whom" picker, fed by the configured user search. */
  alienUserSearch?: { searchId: string; params?: Record<string, string> };
  onSaved: () => void;
};

export function WorklogFormDialog({
  open,
  onOpenChange,
  worklog,
  twinId,
  alienUserSearch,
  onSaved,
}: Props) {
  const { createWorklog, updateWorklog } = useWorklogMutations();
  const userAdapterFactory = useUserConfiguredSelectAdapterFactory();

  // Only the users the configured search returns may be picked: the backend
  // decides whom time can be logged for, so no unrestricted fallback.
  const userAdapter = useMemo(
    () =>
      alienUserSearch
        ? userAdapterFactory(alienUserSearch.searchId, {
            params: alienUserSearch.params,
            strict: true,
          })
        : undefined,
    [userAdapterFactory, alienUserSearch]
  );

  const form = useForm<WorklogFormInput, unknown, WorklogFormValues>({
    resolver: zodResolver(WORKLOG_FORM_SCHEMA),
    defaultValues: toFormValues(worklog),
  });

  // Every opening starts from the entry being edited, or from a blank one.
  useEffect(() => {
    if (open) form.reset(toFormValues(worklog));
  }, [open, worklog, form]);

  async function handleSubmit(values: WorklogFormValues) {
    const minutesSpent = parseWorklogDuration(values.duration)!;
    const description = values.description?.trim() ?? "";

    try {
      if (worklog?.id) {
        await updateWorklog({
          id: worklog.id,
          minutesSpent,
          loggedAt: values.loggedAt,
          description,
          // Reassigning needs extra rights: sent only when actually changed.
          userId:
            alienUserSearch && values.userId && values.userId !== worklog.userId
              ? values.userId
              : undefined,
        });
      } else {
        await createWorklog({
          twinId,
          minutesSpent,
          loggedAt: values.loggedAt,
          description: description || undefined,
          // Sent only when filled; otherwise the time is the current user's.
          userId: alienUserSearch ? values.userId : undefined,
        });
      }
      onOpenChange(false);
      onSaved();
    } catch {
      toast.error(
        worklog ? "Failed to update the worklog." : "Failed to log time."
      );
    }
  }

  const submitting = form.formState.isSubmitting;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && submitting) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{worklog ? "Edit worklog" : "Log time"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex flex-col"
          >
            {/* The dialog brings no padding of its own: the body sets it,
                like the header and the footer do. */}
            <div className="flex flex-col gap-4 px-6 py-5">
              <div className="grid grid-cols-2 gap-3">
                <TextFormField
                  control={form.control}
                  name="duration"
                  label="Time spent"
                  placeholder="1h 30m"
                  autoFocus
                  required
                />
                <TextFormField
                  control={form.control}
                  name="loggedAt"
                  label="Date"
                  type="date"
                  required
                />
              </div>

              {userAdapter && (
                <ComboboxFormField
                  control={form.control}
                  name="userId"
                  label="Log for"
                  description="Leave empty to log the time as yours."
                  selectPlaceholder="Me"
                  searchPlaceholder="Search users..."
                  noItemsText="No users found"
                  {...userAdapter}
                />
              )}

              <TextAreaFormField
                control={form.control}
                name="description"
                label="Description"
                placeholder="What was done"
              />
            </div>

            <DialogFooter className="bg-background rounded-b-2xl p-4 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                {worklog ? "Save" : "Log time"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function toFormValues(worklog?: Worklog_DETAILED): WorklogFormInput {
  return {
    duration: worklog ? formatWorklogMinutes(worklog.minutesSpent) : "",
    loggedAt: worklog?.loggedAt ?? getTodayDateValue(),
    description: worklog?.description ?? "",
    // The combobox shows the selected user by its fields, so the whole user
    // goes in; the schema reduces it to the id.
    userId: worklog?.user?.id ? [{ ...worklog.user, id: worklog.user.id }] : "",
  };
}
