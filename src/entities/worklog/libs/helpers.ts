import { RelatedObjects } from "@/shared/api";

import { Worklog, Worklog_DETAILED } from "../api/types";

export const hydrateWorklogFromMap = (
  dto: Worklog,
  relatedObjects?: RelatedObjects
): Worklog_DETAILED => {
  const hydrated: Worklog_DETAILED = { ...dto };

  if (dto.userId) hydrated.user = relatedObjects?.userMap?.[dto.userId];
  if (dto.authorUserId) {
    hydrated.authorUser = relatedObjects?.userMap?.[dto.authorUserId];
  }

  return hydrated;
};

/** Minutes as a short duration: 90 → "1h 30m", 60 → "1h", 45 → "45m". */
export function formatWorklogMinutes(minutes: number | undefined): string {
  if (minutes === undefined || !Number.isFinite(minutes)) return "";

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

const HOURS_UNIT = "(?:h|hr|hrs|hour|hours|ч|час|часа|часов)";
const MINUTES_UNIT = "(?:m|min|mins|minute|minutes|м|мин|минут|минуты)";
const DURATION_RE = new RegExp(
  `^(?:(\\d+(?:\\.\\d+)?)\\s*${HOURS_UNIT})?\\s*(?:(\\d+)\\s*${MINUTES_UNIT})?$`
);

/**
 * Reads a duration typed by the user into whole minutes. Accepts "1h 30m",
 * "1.5h", "2h", "45m", "1:30" and a bare number, which counts as minutes (the
 * unit the API stores). Returns undefined for anything else or for zero.
 */
export function parseWorklogDuration(input: string): number | undefined {
  const value = input.trim().toLowerCase().replace(",", ".");
  if (value === "") return undefined;

  let minutes: number | undefined;

  const clock = /^(\d+):([0-5]\d)$/.exec(value);
  if (clock) {
    minutes = Number(clock[1]) * 60 + Number(clock[2]);
  } else if (/^\d+$/.test(value)) {
    minutes = Number(value);
  } else {
    const match = DURATION_RE.exec(value);
    if (match && (match[1] || match[2])) {
      minutes = Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0);
    }
  }

  if (minutes === undefined || !Number.isFinite(minutes)) return undefined;
  minutes = Math.round(minutes);
  return minutes > 0 ? minutes : undefined;
}

/** Today in the user's zone, as the "YYYY-MM-DD" a date input and the API use. */
export function getTodayDateValue(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Formats a worklog's business date. It comes as a bare "YYYY-MM-DD", which
 * `new Date()` would read as UTC midnight and shift to the previous day west
 * of Greenwich, so it is built from its parts in the local zone instead.
 */
export function formatWorklogDate(value: string | undefined): string {
  if (!value) return "";

  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = parts
    ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]))
    : new Date(value);
  if (isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(navigator.language, {
    dateStyle: "medium",
  }).format(date);
}
