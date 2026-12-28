"use client";

import { UseFormReturn } from "react-hook-form";
import { z } from "zod";

import {
  ComboboxFormField,
  TextAreaFormField,
  TextFormField,
} from "@/components/form-fields";

import { User } from "@/entities/user";
import {
  Worklog_DETAILED,
  formatWorklogMinutes,
  getTodayDateValue,
  parseWorklogDuration,
} from "@/entities/worklog";
import { OPTIONAL_FIRST_ID_EXTRACTOR, SelectAdapter } from "@/shared/libs";

export const WORKLOG_FORM_SCHEMA = z.object({
  duration: z
    .string()
    .refine((value) => parseWorklogDuration(value) !== undefined, {
      message: "Enter the time spent, e.g. 1h 30m, 45m or 90",
    }),
  loggedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  description: z.string().optional(),
  userId: OPTIONAL_FIRST_ID_EXTRACTOR,
});

export type WorklogFormInput = z.input<typeof WORKLOG_FORM_SCHEMA>;
/** What the form's resolver hands to submit: the picked user as an id. */
export type WorklogFormValues = z.output<typeof WORKLOG_FORM_SCHEMA>;

/** The form's values for an entry, or for a new one logged today. */
export function toWorklogFormValues(
  worklog?: Worklog_DETAILED
): WorklogFormInput {
  return {
    duration: worklog ? formatWorklogMinutes(worklog.minutesSpent) : "",
    loggedAt: worklog?.loggedAt ?? getTodayDateValue(),
    description: worklog?.description ?? "",
    // The combobox shows the selected user by its fields, so the whole user
    // goes in; the schema reduces it to the id.
    userId: worklog?.user?.id ? [{ ...worklog.user, id: worklog.user.id }] : "",
  };
}

/**
 * The fields of the log time / edit sheet. "Log for" shows only when time may
 * be logged for someone else, fed by the configured user search.
 */
export function WorklogFormFields({
  form,
  userAdapter,
}: {
  form: UseFormReturn<WorklogFormInput>;
  userAdapter?: SelectAdapter<User>;
}) {
  return (
    <>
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
    </>
  );
}
