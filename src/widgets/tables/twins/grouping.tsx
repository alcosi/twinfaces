import { DataListOptionV1 } from "@/entities/datalist-option";
import {
  TWIN_SELF_FIELD_KEY_TO_ID_MAP,
  TwinCountGroup,
  buildTwinFieldClause,
} from "@/entities/twin";
import { TwinClassField } from "@/entities/twin-class-field";
import { TwinFilters, Twin_DETAILED } from "@/entities/twin/server";
import { User } from "@/entities/user";
import { TwinClassResourceLink } from "@/features/twin-class/ui";
import { TwinClassStatusResourceLink } from "@/features/twin-status/ui";
import { TwinResourceLink, getTwinLinkLabel } from "@/features/twin/ui";
import { UserResourceLink } from "@/features/user/ui";
import { NULLIFY_UUID_VALUE, formatIntlDate } from "@/shared/libs";

import {
  CountGroupField,
  GroupNarrowing,
  narrowBy,
} from "../../crud-data-table";

/** Static twin fields the count endpoint groups by. */
export const TWIN_GROUP_FIELDS: CountGroupField<TwinCountGroup, TwinFilters>[] =
  [
    {
      key: "status",
      label: "Status",
      groupField: TWIN_SELF_FIELD_KEY_TO_ID_MAP.statusId,
      getValue: (g) => g.twinStatusId,
      getText: (g) => g.status?.name,
      renderLabel: (g) =>
        g.status && <TwinClassStatusResourceLink data={g.status} withTooltip />,
      narrow: narrowBy.idList<TwinFilters>("statusIdList"),
    },
    {
      key: "twinClass",
      label: "Twin class",
      groupField: TWIN_SELF_FIELD_KEY_TO_ID_MAP.twinClassId,
      getValue: (g) => g.twinClassId,
      getText: (g) => g.twinClass?.name,
      renderLabel: (g) =>
        g.twinClass && <TwinClassResourceLink data={g.twinClass} withTooltip />,
      narrow: narrowBy.idList<TwinFilters>("twinClassIdList"),
    },
    {
      key: "assignee",
      label: "Assignee",
      groupField: TWIN_SELF_FIELD_KEY_TO_ID_MAP.assignerUserId,
      getValue: (g) => g.assignerUserId,
      getText: (g) => g.assignerUser?.fullName,
      renderLabel: (g) =>
        g.assignerUser && (
          <UserResourceLink data={g.assignerUser} withTooltip />
        ),
      narrow: narrowBy.idList<TwinFilters>("assignerUserIdList"),
    },
    {
      key: "author",
      label: "Author",
      groupField: TWIN_SELF_FIELD_KEY_TO_ID_MAP.authorUserId,
      getValue: (g) => g.createdByUserId,
      getText: (g) => g.createdByUser?.fullName,
      renderLabel: (g) =>
        g.createdByUser && (
          <UserResourceLink data={g.createdByUser} withTooltip />
        ),
      narrow: narrowBy.idList<TwinFilters>("createdByUserIdList"),
    },
    {
      key: "head",
      label: "Head",
      groupField: TWIN_SELF_FIELD_KEY_TO_ID_MAP.headTwinId,
      getValue: (g) => g.headTwinId,
      // Head groups read like the head links: by main alias (TWINS-987).
      getText: (g) => g.headTwin && getTwinLinkLabel(g.headTwin),
      renderLabel: (g) =>
        g.headTwin && <TwinResourceLink data={g.headTwin} withTooltip />,
      narrow: narrowBy.idList<TwinFilters>("headTwinIdList"),
    },
  ];

type ClassFieldKind =
  | "numeric"
  | "date"
  | "boolean"
  | "text"
  | "select"
  | "user"
  | "link";

const CLASS_FIELD_KIND: Record<string, ClassFieldKind> = {
  numericFieldV1: "numeric",
  dateScrollV1: "date",
  booleanV1: "boolean",
  textV1: "text",
  selectListV1: "select",
  selectLongV1: "select",
  selectSharedInHeadV1: "select",
  selectUserV1: "user",
  selectUserLongV1: "user",
  selectLinkV1: "link",
  selectLinkLongV1: "link",
};

/**
 * Class field types the backend groups by for any storage. User and text
 * fields are countable only for some storages (space-role users and
 * non-indexed text answer "not countable"), so they are only offered when a
 * widget lists them explicitly.
 */
const RELIABLY_GROUPABLE_KINDS = new Set<ClassFieldKind>([
  "numeric",
  "date",
  "boolean",
  "select",
  "link",
]);

function classFieldKind(field: TwinClassField): ClassFieldKind | undefined {
  const fieldType = field.descriptor?.fieldType as string | undefined;
  return fieldType ? CLASS_FIELD_KIND[fieldType] : undefined;
}

export function isReliablyGroupableClassField(field: TwinClassField) {
  const kind = classFieldKind(field);
  return Boolean(kind && RELIABLY_GROUPABLE_KINDS.has(kind));
}

/** Whether the field's groups carry data list option ids. */
export function isOptionClassField(field: TwinClassField) {
  return classFieldKind(field) === "select";
}

/**
 * A group field over a class field: the count endpoint groups by its id and
 * returns the value in `groupedFieldValues`; opening a group adds a condition
 * on that value to `fieldsFilter`.
 */
export function buildClassFieldGroupField(
  field: TwinClassField,
  label?: string,
  /** How a link group's twin reads (TWINS-987). */
  displayMode?: string
): CountGroupField<TwinCountGroup, TwinFilters> | undefined {
  const fieldId = field.id;
  const kind = classFieldKind(field);
  if (!fieldId || !kind) return undefined;

  const rawValue = (g: TwinCountGroup) => g.groupedFieldValues?.[fieldId];
  const object = <T,>(g: TwinCountGroup) =>
    g.groupedObjects?.[fieldId] as T | undefined;

  function getValue(g: TwinCountGroup) {
    const value = rawValue(g);
    return value == null ? undefined : String(value);
  }

  function getText(g: TwinCountGroup) {
    const value = rawValue(g);
    if (value == null) return undefined;

    switch (kind) {
      case "date":
        return safeDate(String(value));
      case "boolean":
        return value === true || value === "true" ? "Yes" : "No";
      case "select":
        return object<DataListOptionV1>(g)?.name ?? String(value);
      case "user":
        return object<User>(g)?.fullName ?? String(value);
      case "link": {
        const twin = object<Twin_DETAILED>(g);
        return twin ? getTwinLinkLabel(twin, displayMode) : String(value);
      }
      default:
        return String(value);
    }
  }

  function renderLabel(g: TwinCountGroup) {
    if (kind === "user") {
      const user = object<User>(g);
      return user && <UserResourceLink data={user} withTooltip />;
    }
    if (kind === "link") {
      const twin = object<Twin_DETAILED>(g);
      return (
        twin && (
          <TwinResourceLink data={twin} withTooltip displayMode={displayMode} />
        )
      );
    }
    return undefined;
  }

  return {
    key: `field:${fieldId}`,
    label: label || field.name || field.key || fieldId,
    groupField: fieldId,
    getValue,
    getText,
    renderLabel,
    narrow: narrowByClassField(fieldId, kind),
  };
}

function narrowByClassField(
  fieldId: string,
  kind: ClassFieldKind
): GroupNarrowing<TwinFilters> {
  function condition(
    value: string | null
  ): { type: string } & Record<string, unknown> {
    switch (kind) {
      case "numeric":
        return { type: "TwinFieldSearchNumericV1", equals: value };
      case "date":
        return value === null
          ? { type: "TwinFieldSearchDateV1", empty: true }
          : { type: "TwinFieldSearchDateV1", equals: value };
      case "boolean":
        return { type: "TwinFieldSearchBooleanV1", value: value === "true" };
      case "select":
        // Not set: the nullify marker asks for twins without an option.
        return {
          type: "TwinFieldSearchListV1",
          optionsAnyOfList: [value ?? NULLIFY_UUID_VALUE],
        };
      case "user":
        // Not set: the nullify marker asks for twins without a user.
        return {
          type: "TwinFieldSearchUserV1",
          idList: [value ?? NULLIFY_UUID_VALUE],
        };
      case "link":
        // Not set: the nullify marker asks for twins without a linked twin.
        return {
          type: "TwinFieldSearchIdV1",
          idList: [value ?? NULLIFY_UUID_VALUE],
        };
      case "text":
        return { type: "TwinFieldSearchTextV1", valueLikeAnyOfList: [value] };
    }
  }

  return {
    // A clause of its own: clauses are ANDed with what the filters hold.
    apply: (filters, value) => {
      const current = (
        filters as {
          fieldsFilter?: {
            clauses?: ReturnType<typeof buildTwinFieldClause>[];
          };
        }
      ).fieldsFilter;
      return {
        ...filters,
        fieldsFilter: {
          ...current,
          clauses: [
            ...(current?.clauses ?? []),
            buildTwinFieldClause([
              { twinClassFieldId: fieldId, twinFieldSearch: condition(value) },
            ]),
          ],
        },
      } as TwinFilters;
    },
    // Only the date (`empty`) and id searches — link, select and user, with
    // the nullify marker — can ask for an empty value.
    supportsNoValue:
      kind === "date" ||
      kind === "link" ||
      kind === "select" ||
      kind === "user",
  };
}

function safeDate(value: string) {
  try {
    return formatIntlDate(value, "date");
  } catch {
    return value;
  }
}

/**
 * The head grouping with its twins read the way the face config asks
 * (TWINS-987); other base fields have no display modes.
 */
export function withHeadDisplayMode(
  field: CountGroupField<TwinCountGroup, TwinFilters>,
  displayMode: string | undefined
): CountGroupField<TwinCountGroup, TwinFilters> {
  if (!displayMode || field.key !== "head") return field;

  return {
    ...field,
    getText: (g) => g.headTwin && getTwinLinkLabel(g.headTwin, displayMode),
    renderLabel: (g) =>
      g.headTwin && (
        <TwinResourceLink
          data={g.headTwin}
          withTooltip
          displayMode={displayMode}
        />
      ),
  };
}
