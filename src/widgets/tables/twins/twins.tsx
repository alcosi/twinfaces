"use client";

import { ColumnDef, PaginationState } from "@tanstack/react-table";
import {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FieldValues, UseFormReturn, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AutoFormValueInfo } from "@/components/auto-field";

import {
  DataListOptionV1,
  useDatalistOptionSearch,
} from "@/entities/datalist-option";
import { FaceTC001ViewRs, FaceWT001 } from "@/entities/face";
import {
  STATIC_TWIN_FIELD_ID_TO_FILTERS_KEY_MAP,
  TWIN_CLASS_FIELD_TYPE_TO_SEARCH_PAYLOAD,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP,
  TwinCountGroup,
  TwinFormValues,
  TwinSelfFieldId,
  isSelfFieldEditableByWorkaround,
  twinFormResolver,
  useCreateTwin,
  useTwinCount,
  useTwinFilters,
  useTwinSearch,
} from "@/entities/twin";
import {
  TwinClass_DETAILED,
  useFetchTwinClassById,
} from "@/entities/twin-class";
import { TwinClassField } from "@/entities/twin-class-field";
import {
  TwinCreateRq,
  TwinFilterKeys,
  TwinFilters,
  TwinFiltersBySearchId,
  Twin_DETAILED,
} from "@/entities/twin/server";
import { TwinFieldUI, isTwinFieldEditable } from "@/entities/twinField";
import { User } from "@/entities/user";
import { DatalistOptionResourceLink } from "@/features/datalist-option/ui";
import { TwinClassResourceLink } from "@/features/twin-class/ui";
import {
  TwinFieldEditor,
  TwinResourceLink,
  TwinStatusActions,
} from "@/features/twin/ui";
import { SELF_FIELD_MAP } from "@/features/twin/ui/field-editor/constants";
import { UserGroupResourceLink } from "@/features/user-group/ui";
import { UserResourceLink } from "@/features/user/ui";
import { CountResult, PagedResponse, SortV1 } from "@/shared/api";
import {
  formatIntlDate,
  isEmptyString,
  isPopulatedArray,
  isUndefined,
} from "@/shared/libs";
import { GuidWithCopy } from "@/shared/ui";

import {
  CreateVariant,
  CrudDataTable,
  DataTableHandle,
  FiltersState,
  SortableHeader,
  buildCountGroupings,
} from "../../crud-data-table";
import { TC001Form } from "../../faces/widgets/views/index.client";
import { TwinFormFields } from "./form-fields";
import {
  TWIN_GROUP_FIELDS,
  buildClassFieldGroupField,
  isOptionClassField,
  isReliablyGroupableClassField,
  withHeadDisplayMode,
} from "./grouping";

// Default header titles for the twin self (static) columns, keyed by field id.
const STATIC_FIELD_TITLES: Record<string, string> = {
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.id]: "ID",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.twinClassId]: "Twin class",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.mainAlias]: "Alias",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.externalId]: "External ID",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.ownerUserId]: "Owner",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.flavorDataListOptionId]: "Flavor",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.sortOrder]: "Sort order",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.name]: "Name",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.statusId]: "Status",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.description]: "Description",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.authorUserId]: "Author",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.assignerUserId]: "Assignee",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.headTwinId]: "Head",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.tags]: "Tags",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.markers]: "Markers",
  [TWIN_SELF_FIELD_KEY_TO_ID_MAP.createdAt]: "Created at",
};

// Static columns the v4 search can sort on. Sorting is expressed via the
// field's TwinClassFieldId, so the field id doubles as the sort key.
const SORTABLE_STATIC_FIELD_IDS = new Set<string>([
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.twinClassId,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.name,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.description,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.statusId,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.authorUserId,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.assignerUserId,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.createdAt,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.mainAlias,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.sortOrder,
]);

// Static columns added for the base fields that tables without a configured
// column list keep out of the default view (still available in the manager).
const HIDDEN_BY_DEFAULT_STATIC_FIELD_IDS = new Set<string>([
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.externalId,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP.sortOrder,
]);

/**
 * Builds a column header for a static field: a sortable header (sorting by the
 * field id) when the field supports it, otherwise the plain title. Keeps the
 * sortable behaviour intact even when a custom column label is supplied.
 */
function renderTwinHeader(
  fieldId: string,
  title: string
): ColumnDef<Twin_DETAILED>["header"] {
  if (SORTABLE_STATIC_FIELD_IDS.has(fieldId)) {
    return function () {
      return <SortableHeader title={title} sortField={fieldId} />;
    };
  }
  return title;
}

/** A field the table may be grouped by, as a widget configures it. */
export type TwinsTableGroupField = {
  twinClassFieldId: string;
  label?: string;
  /** The class field behind it; absent for base twin fields. */
  field?: TwinClassField;
  /** How a twin-link group's caption reads (TWINS-987). */
  displayMode?: string;
};

/**
 * A create sheet supplied by the caller (e.g. WT001 create forms) instead of
 * the class-picking one built here.
 */
export type TwinsTableCreateSheet = {
  form: UseFormReturn<FieldValues>;
  title?: string;
  renderFields: () => ReactNode;
  onSubmit: (values: FieldValues) => Promise<void>;
  /**
   * Form values that create the twin under `headTwinId` — for "+" on a head
   * group of the grouped view. Absent, or undefined for a head the forms
   * can't take: no create in head groups.
   */
  valuesForHead?: (headTwinId: string) => FieldValues | undefined;
  /** Several forms: "+" asks which one first, then opens the sheet on it. */
  variants?: CreateVariant[];
};

/** A filter panel that replaces the one built from the columns. */
export type TwinsTableFilterPanel = {
  filtersInfo: Record<string, AutoFormValueInfo>;
  mapFiltersToPayload: (
    values: Record<string, unknown>
  ) => TwinFiltersBySearchId;
};

const NO_SEARCH_PARAMS: Record<string, string> = {};

/** The key of the head grouping among `TWIN_GROUP_FIELDS`. */
const HEAD_GROUP_KEY = "head";

type Props = {
  title?: string;
  enabledColumns?: FaceWT001["columns"];
  /**
   * The class fields behind `enabledColumns`, already resolved. Given, the
   * table does not fetch `baseTwinClassId` for them.
   */
  twinClassFields?: TwinClassField[];
  filterPanel?: TwinsTableFilterPanel;
  /** Fields offered for grouping, in order; every supported one by default. */
  groupFields?: TwinsTableGroupField[];
  /** Field ids the table is grouped by until the user picks their own. */
  defaultGroupFieldIds?: string[];
  /** View the table opens with: table (default), cards or pie charts. */
  defaultViewMode?: FaceWT001["defaultViewMode"];
  /** Replaces the built-in create sheet; also turns creation on. */
  createSheet?: TwinsTableCreateSheet;
  showCreateButton?: boolean;
  resourceNavigationEnabled?: boolean;
  /**
   * Jira-style editing: a click on a class-field cell the user may change
   * (EDIT on the twin, the field not locked) edits it in place; other cells
   * keep the row click.
   */
  inlineEdit?: boolean;
  // === start === NOTE: Filtering criteria for retrieving related twins
  baseTwinClassId?: string;
  baseTwinClassIdList?: string[];
  targetHeadTwinId?: string;
  searchId?: string;
  searchParams?: Record<string, string>;
  // === end ===
  modalCreateData?: FaceTC001ViewRs;
  onRowClick?: (row: Twin_DETAILED) => void;
  getRowHref?: (row: Twin_DETAILED) => string | undefined;
  businessAccountId?: string;
};

export function TwinsTable({
  title = "Twins",
  enabledColumns,
  baseTwinClassId,
  baseTwinClassIdList,
  targetHeadTwinId,
  showCreateButton = true,
  resourceNavigationEnabled = true,
  inlineEdit = false,
  modalCreateData,
  onRowClick,
  getRowHref,
  searchId,
  searchParams = NO_SEARCH_PARAMS,
  businessAccountId,
  twinClassFields: resolvedTwinClassFields,
  filterPanel,
  groupFields,
  defaultGroupFieldIds,
  defaultViewMode,
  createSheet,
}: Props) {
  const tableRef = useRef<DataTableHandle>(null);
  const [twinClassFields, setTwinClassFields] = useState<
    TwinClass_DETAILED["fields"]
  >([]);
  // NOTE: `twinClassFields` is passed directly into `useTwinFilters`, which may trigger unnecessary recomputations.
  // If this component becomes a performance bottleneck, consider memoizing `twinClassFields` via `useMemo`.
  const { buildFilterFields, mapFiltersToPayload } = useTwinFilters({
    baseTwinClassId,
    twinClassFields,
    enabledColumns,
  });
  const { fetchTwinClassById } = useFetchTwinClassById();
  const { searchTwins, searchTwinBySearchId } = useTwinSearch();
  const { countTwins, countTwinsBySearchId } = useTwinCount();
  const { createTwin } = useCreateTwin();
  const { searchDatalistOptions } = useDatalistOptionSearch();
  // Option names already fetched for groups, by option id.
  const optionCacheRef = useRef(new Map<string, DataListOptionV1>());

  const enabledFilters = isPopulatedArray(enabledColumns)
    ? enabledColumns.reduce((acc: TwinFilterKeys[], col) => {
        const fieldId = col.twinClassFieldId as TwinSelfFieldId;
        const key = STATIC_TWIN_FIELD_ID_TO_FILTERS_KEY_MAP[fieldId];

        if (!isUndefined(key)) acc.push(key);

        return acc;
      }, [])
    : undefined;

  // How the head column renders its twin (TWINS-987), from the face config.
  const headDisplayMode = enabledColumns?.find(
    (col) => col.twinClassFieldId === TWIN_SELF_FIELD_KEY_TO_ID_MAP.headTwinId
  )?.displayMode;

  // WORKAROUND: name/description are not in the twin's fieldsMap yet, so
  // they get an in-place editor on twins that can be edited at all. Returns
  // undefined where the plain value shows instead.
  function renderSelfFieldEditor(
    twin: Twin_DETAILED,
    key: "name" | "description",
    label: string
  ) {
    if (!inlineEdit || !isSelfFieldEditableByWorkaround(twin, key)) {
      return undefined;
    }

    const fieldId = TWIN_SELF_FIELD_KEY_TO_ID_MAP[key];

    return (
      // The cell is the field's editor: its clicks stay here and do not
      // open the row.
      <div onClick={(event) => event.stopPropagation()}>
        <TwinFieldEditor
          // One editor open at a time across the whole table.
          id={`${twin.id}:${key}`}
          field={{
            id: fieldId,
            key,
            value: twin[key] ?? "",
            descriptor: SELF_FIELD_MAP[fieldId].descriptor,
            editable: true,
          }}
          twinId={twin.id}
          twin={twin}
          editable
          canUpdate
          compact
          disabled={!resourceNavigationEnabled}
          onSuccess={() => tableRef.current?.refresh()}
          placeholder={`Add ${lowerFirst(label)}`}
        />
      </div>
    );
  }

  const staticColDefs: Record<string, ColumnDef<Twin_DETAILED>> = {
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.id]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.id,
      accessorKey: "id",
      header: "ID",
      cell: (data) => <GuidWithCopy value={data.row.original.id} />,
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.twinClassId]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.twinClassId,
      accessorKey: "twinClassId",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.twinClassId,
        "Twin class"
      ),
      cell: ({ row: { original } }) =>
        original.twinClass && (
          <div className="inline-flex max-w-48">
            <TwinClassResourceLink
              data={original.twinClass as TwinClass_DETAILED}
              withTooltip
              disabled={!resourceNavigationEnabled}
            />
          </div>
        ),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.mainAlias]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.mainAlias,
      accessorKey: "mainAlias",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.mainAlias,
        "Alias"
      ),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.externalId]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.externalId,
      accessorKey: "externalId",
      header: "External ID",
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.sortOrder]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.sortOrder,
      accessorKey: "sortOrder",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.sortOrder,
        "Sort order"
      ),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.name]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.name,
      accessorKey: "name",
      header: renderTwinHeader(TWIN_SELF_FIELD_KEY_TO_ID_MAP.name, "Name"),
      cell: ({ row: { original } }) =>
        renderSelfFieldEditor(original, "name", "Name") ?? original.name,
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.statusId]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.statusId,
      accessorKey: "statusId",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.statusId,
        "Status"
      ),
      cell: ({ row: { original } }) => (
        <div className="inline-flex max-w-48 items-center gap-2">
          {original.status && (
            <TwinStatusActions
              twin={original}
              allowNavigation={!resourceNavigationEnabled}
              onTransitionSuccess={handleOnTransitionPerformSuccess}
            />
          )}
        </div>
      ),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.description]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.description,
      accessorKey: "description",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.description,
        "Description"
      ),
      cell: ({ row: { original } }) =>
        renderSelfFieldEditor(original, "description", "Description") ??
        (original.description && (
          <div className="text-muted-foreground line-clamp-2 max-w-64">
            {original.description}
          </div>
        )),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.authorUserId]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.authorUserId,
      accessorKey: "authorUserId",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.authorUserId,
        "Author"
      ),
      cell: ({ row: { original } }) =>
        original.authorUser && (
          <div className="inline-flex max-w-48">
            <UserResourceLink
              data={original.authorUser as User}
              withTooltip
              disabled={!resourceNavigationEnabled}
            />
          </div>
        ),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.assignerUserId]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.assignerUserId,
      accessorKey: "assignerUserId",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.assignerUserId,
        "Assignee"
      ),
      cell: ({ row: { original } }) => {
        // TOOL: when back in stock, the tool sits in its linked storage —
        // show that instead of the assignee (who matters only while in use).
        const storageTwin =
          original.twinClass?.key === "TOOL" &&
          original.status?.key === "available"
            ? original.forwardLinkedTwins?.[0]
            : undefined;

        return storageTwin ? (
          <div className="inline-flex max-w-48">
            <TwinResourceLink
              data={storageTwin}
              withTooltip
              disabled={!resourceNavigationEnabled}
            />
          </div>
        ) : (
          original.assignerUser && (
            <div className="inline-flex max-w-48">
              <UserResourceLink
                data={original.assignerUser as User}
                withTooltip
                disabled={!resourceNavigationEnabled}
              />
            </div>
          )
        );
      },
    },
    // Domain-user twins: the owner user (their search response never carries
    // userGroupMap — search requests no user-group mode — so groups alone would
    // leave the column empty); group chips are appended when they are present.
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.ownerUserId]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.ownerUserId,
      accessorKey: "ownerUserId",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.ownerUserId,
        "Owner"
      ),
      cell: ({ row: { original } }) =>
        (original.ownerUser || isPopulatedArray(original.ownerUserGroups)) && (
          <div className="inline-flex max-w-48 flex-wrap items-center gap-2">
            {original.ownerUser && (
              <UserResourceLink
                data={original.ownerUser as User}
                withTooltip
                disabled={!resourceNavigationEnabled}
              />
            )}
            {original.ownerUserGroups?.map((group) => (
              <UserGroupResourceLink
                key={group.id}
                data={group}
                withTooltip
                disabled={!resourceNavigationEnabled}
              />
            ))}
          </div>
        ),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.headTwinId]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.headTwinId,
      accessorKey: "headTwinId",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.headTwinId,
        "Head"
      ),
      cell: ({ row: { original } }) =>
        original.headTwinId && original.headTwin ? (
          <div className="inline-flex max-w-48">
            <TwinResourceLink
              data={original.headTwin}
              withTooltip
              disabled={!resourceNavigationEnabled}
              displayMode={headDisplayMode}
            />
          </div>
        ) : null,
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.tags]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.tags,
      accessorKey: "tags",
      header: "Tags",
      cell: ({ row: { original } }) =>
        isPopulatedArray(original.tags) && (
          <div className="inline-flex max-w-48 flex-wrap gap-2">
            {original.tags.map((tag) => (
              <DatalistOptionResourceLink
                key={tag.id}
                data={tag}
                disabled={!resourceNavigationEnabled}
              />
            ))}
          </div>
        ),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.markers]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.markers,
      accessorKey: "markers",
      header: "Markers",
      cell: ({ row: { original } }) =>
        isPopulatedArray(original.markers) && (
          <div className="inline-flex max-w-48 flex-wrap gap-2">
            {original.markers.map((marker) => (
              <DatalistOptionResourceLink
                key={marker.id}
                data={{
                  ...marker,
                  dataListId: original.twinClass?.markersDataListId,
                }}
                withTooltip
                disabled={!resourceNavigationEnabled}
              />
            ))}
          </div>
        ),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.createdAt]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.createdAt,
      accessorKey: "createdAt",
      header: renderTwinHeader(
        TWIN_SELF_FIELD_KEY_TO_ID_MAP.createdAt,
        "Created at"
      ),
      cell: ({ row: { original } }) =>
        original.createdAt &&
        formatIntlDate(original.createdAt, "datetime-local"),
    },
    [TWIN_SELF_FIELD_KEY_TO_ID_MAP.flavorDataListOptionId]: {
      id: TWIN_SELF_FIELD_KEY_TO_ID_MAP.flavorDataListOptionId,
      accessorKey: "flavorDataListOptionId",
      header: "Flavor",
      cell: ({ row: { original } }) =>
        original.flavor && (
          <div className="inline-flex max-w-48 flex-wrap gap-2">
            <DatalistOptionResourceLink
              data={original.flavor}
              disabled={!resourceNavigationEnabled}
            />
          </div>
        ),
    },
  };
  const staticFieldColumnMap = isPopulatedArray(enabledColumns)
    ? Object.fromEntries(
        enabledColumns.reduce<[string, ColumnDef<Twin_DETAILED>][]>(
          (acc, { twinClassFieldId: fieldId, label }) => {
            const colDef = fieldId ? staticColDefs[fieldId] : undefined;
            if (fieldId && colDef) {
              acc.push([
                fieldId,
                {
                  ...colDef,
                  header: renderTwinHeader(
                    fieldId,
                    label ?? STATIC_FIELD_TITLES[fieldId] ?? fieldId
                  ),
                } as ColumnDef<Twin_DETAILED>,
              ]);
            }
            return acc;
          },
          []
        )
      )
    : staticColDefs;
  const [columnMap, setColumnMap] = useState(staticFieldColumnMap);
  const defaultVisibleColumns = isPopulatedArray(enabledColumns)
    ? enabledColumns.reduce<ColumnDef<Twin_DETAILED>[]>((acc, col) => {
        if (getColumnVisibility(col) !== "HIDE" && col.twinClassFieldId) {
          const def = columnMap[col.twinClassFieldId];
          if (def) acc.push(def);
        }
        return acc;
      }, [])
    : Object.values(staticColDefs).filter(
        (col) => !HIDDEN_BY_DEFAULT_STATIC_FIELD_IDS.has(col.id ?? "")
      );

  useEffect(() => {
    if (!isPopulatedArray(enabledColumns)) return;

    if (resolvedTwinClassFields) {
      const { supportedFields, columnEntries } =
        extractTwinFieldColumnsAndFilters({
          fields: resolvedTwinClassFields,
          enabledColumns,
          resourceNavigationEnabled,
          inlineEdit,
          onCellEdited: () => tableRef.current?.refresh(),
        });

      setTwinClassFields(supportedFields);
      setColumnMap((prev) => ({
        ...prev,
        ...Object.fromEntries(columnEntries),
      }));
      return;
    }

    if (isUndefined(baseTwinClassId)) return;

    fetchTwinClassById({
      id: baseTwinClassId,
      query: {
        lazyRelation: false,
        showTwinClassMode: "SHORT",
        showTwinClass2TwinClassFieldMode: "DETAILED",
        showTwinClassFieldCollectionMode: "SHOW",
      },
    }).then(({ fields = [] }) => {
      const { supportedFields, columnEntries } =
        extractTwinFieldColumnsAndFilters({
          fields,
          enabledColumns,
          resourceNavigationEnabled,
          inlineEdit,
          onCellEdited: () => tableRef.current?.refresh(),
        });

      setTwinClassFields(supportedFields);
      setColumnMap((prev) => ({
        ...prev,
        ...Object.fromEntries(columnEntries),
      }));
    });
  }, [
    baseTwinClassId,
    enabledColumns,
    fetchTwinClassById,
    resolvedTwinClassFields,
    inlineEdit,
  ]);

  // Resolves the table filters into a search payload, applying the
  // component-level scoping overrides (base twin class, head twin, owner
  // business account). Shared by the data fetch and the chart count.
  const resolveTwinFilters = useCallback(
    (rawFilters: Record<string, unknown>) => {
      const _baseFilters = (
        filterPanel
          ? filterPanel.mapFiltersToPayload(rawFilters)
          : mapFiltersToPayload(rawFilters as Record<TwinFilterKeys, unknown>)
      ) as TwinFilters;

      return {
        ..._baseFilters,
        twinClassExtendsHierarchyContainsIdList: baseTwinClassIdList
          ? baseTwinClassIdList
          : baseTwinClassId
            ? [baseTwinClassId]
            : _baseFilters.twinClassExtendsHierarchyContainsIdList,
        headTwinIdList: targetHeadTwinId
          ? [targetHeadTwinId]
          : _baseFilters.headTwinIdList,
        ownerBusinessAccountIdList: businessAccountId
          ? [businessAccountId]
          : undefined,
      };
    },
    [
      filterPanel,
      mapFiltersToPayload,
      baseTwinClassId,
      baseTwinClassIdList,
      targetHeadTwinId,
      businessAccountId,
    ]
  );

  async function fetchTwins({
    pagination,
    filters,
    sort,
  }: {
    pagination?: PaginationState;
    filters: FiltersState;
    sort?: SortV1;
  }): Promise<PagedResponse<Twin_DETAILED>> {
    const resolvedFilters = resolveTwinFilters(filters.filters);

    try {
      return searchId
        ? await searchTwinBySearchId({
            searchId,
            searchParams,
            pagination,
            filters: resolvedFilters,
            sort,
          })
        : await searchTwins({
            pagination,
            filters: resolvedFilters,
            sort,
          });
    } catch {
      toast.error("Failed to fetch twins");
      return { data: [], pagination: {} };
    }
  }

  // The group fields on offer: those a widget lists — in its order, under its
  // labels — or else the static ones plus the column class fields the backend
  // can group by.
  const twinGroupFields = useMemo(
    () =>
      groupFields
        ? groupFields.flatMap(
            ({ twinClassFieldId, label, field, displayMode }) => {
              const staticField = TWIN_GROUP_FIELDS.find(
                (item) => item.groupField === twinClassFieldId
              );
              if (staticField) {
                return [
                  {
                    ...withHeadDisplayMode(staticField, displayMode),
                    label: label || staticField.label,
                  },
                ];
              }
              const classField =
                field && buildClassFieldGroupField(field, label, displayMode);
              return classField ? [classField] : [];
            }
          )
        : [
            ...TWIN_GROUP_FIELDS,
            ...(resolvedTwinClassFields ?? [])
              .filter(isReliablyGroupableClassField)
              .flatMap((field) => {
                const column = enabledColumns?.find(
                  (col) => col.twinClassFieldId === field.id
                );
                const classField = buildClassFieldGroupField(
                  field,
                  column?.label
                );
                return classField ? [classField] : [];
              }),
          ],
    [groupFields, resolvedTwinClassFields, enabledColumns]
  );

  // The class fields whose groups carry data list option ids.
  const optionFieldIds = useMemo(
    () =>
      new Set(
        [
          ...(groupFields ?? []).map((item) => item.field),
          ...(resolvedTwinClassFields ?? []),
        ]
          .filter((field): field is TwinClassField => Boolean(field?.id))
          .filter(isOptionClassField)
          .map((field) => field.id!)
      ),
    [groupFields, resolvedTwinClassFields]
  );

  // The group endpoint returns option ids without the options; fetch the
  // names of those it did not relate.
  const withOptionNames = useCallback(
    async (
      groupField: string,
      result: CountResult<TwinCountGroup>
    ): Promise<CountResult<TwinCountGroup>> => {
      if (!optionFieldIds.has(groupField)) return result;

      const cache = optionCacheRef.current;
      const missing = result.items
        .filter((group) => !group.groupedObjects?.[groupField])
        .map((group) => group.groupedFieldValues?.[groupField])
        .filter((id): id is string => typeof id === "string" && !cache.has(id));

      if (missing.length) {
        try {
          const { data } = await searchDatalistOptions({
            filters: { idList: [...new Set(missing)] },
            pagination: { pageIndex: 0, pageSize: missing.length },
          });
          data.forEach((option) => option.id && cache.set(option.id, option));
        } catch {
          // The groups keep their ids as labels.
        }
      }

      return {
        ...result,
        items: result.items.map((group) => {
          const id = group.groupedFieldValues?.[groupField];
          const option = typeof id === "string" ? cache.get(id) : undefined;
          return option && !group.groupedObjects?.[groupField]
            ? {
                ...group,
                groupedObjects: {
                  ...group.groupedObjects,
                  [groupField]: option,
                },
              }
            : group;
        }),
      };
    },
    [optionFieldIds, searchDatalistOptions]
  );

  const defaultGroupFieldKeys = useMemo(
    () =>
      defaultGroupFieldIds?.flatMap((id) => {
        const field = twinGroupFields.find((item) => item.groupField === id);
        return field ? [field.key] : [];
      }),
    [defaultGroupFieldIds, twinGroupFields]
  );

  // Server-side breakdowns bound to the active filters: the pie charts, and
  // the multi-level grouping of the table view. A configured search groups
  // through /private/twin/group/{searchId}/v1 so the groups match its rows;
  // otherwise /private/twin/group/v1.
  const { chartGroupings, grouping } = useMemo(
    () =>
      buildCountGroupings<Twin_DETAILED, TwinCountGroup, TwinFilters>({
        fields: twinGroupFields,
        resolveFilters: ({ filters }) => resolveTwinFilters(filters),
        count: async (args) =>
          withOptionNames(
            args.groupField,
            searchId
              ? await countTwinsBySearchId({ searchId, searchParams, ...args })
              : await countTwins(args)
          ),
        fetchRows: searchId
          ? ({ filters, pagination, sort }) =>
              searchTwinBySearchId({
                searchId,
                searchParams,
                filters,
                pagination,
                sort,
              })
          : ({ filters, pagination, sort }) =>
              searchTwins({ pagination, filters, sort }),
      }),
    [
      twinGroupFields,
      searchId,
      searchParams,
      countTwins,
      countTwinsBySearchId,
      withOptionNames,
      searchTwins,
      searchTwinBySearchId,
      resolveTwinFilters,
    ]
  );

  const form = useForm<TwinFormValues>({
    resolver: twinFormResolver,
    defaultValues: {
      classId: "",
      name: "",
      description: "",
      isSketch: modalCreateData?.faceTwinCreate?.sketchMode,
    },
  });

  async function handleOnCreateSubmit(formValues: TwinFormValues) {
    const body: TwinCreateRq = { ...formValues };

    await createTwin({ body });
    toast.success(`Twin ${body.name} is created successfully!`);
  }

  function handleOnTransitionPerformSuccess() {
    tableRef.current?.resetPage();
    toast.success("Transition is performed successfully");
  }

  const orderedColumns = isPopulatedArray(enabledColumns)
    ? enabledColumns.reduce<ColumnDef<Twin_DETAILED>[]>((acc, col) => {
        const fieldId = col.twinClassFieldId;
        const def = fieldId ? columnMap[fieldId] : undefined;
        if (def) {
          acc.push(
            getColumnVisibility(col) === "PIN"
              ? { ...def, meta: { ...def.meta, pinned: true } }
              : def
          );
        }
        return acc;
      }, [])
    : [];

  return (
    <CrudDataTable
      permissionSegment="twins"
      ref={tableRef}
      title={title}
      columns={
        isPopulatedArray(orderedColumns)
          ? orderedColumns
          : Object.values(columnMap)
      }
      getRowId={(row) => row.id}
      fetcher={(pagination, filters, sort) =>
        fetchTwins({ pagination, filters, sort })
      }
      chartGroupings={chartGroupings}
      grouping={grouping}
      defaultGroupFieldKeys={defaultGroupFieldKeys}
      defaultLayoutMode={defaultViewMode === "CARD" ? "list" : "grid"}
      defaultChartMode={defaultViewMode === "PIE_CHART"}
      filters={{
        filtersInfo: filterPanel
          ? filterPanel.filtersInfo
          : buildFilterFields(enabledFilters),
      }}
      defaultVisibleColumns={defaultVisibleColumns}
      getCreateValuesForGroup={
        createSheet?.valuesForHead
          ? (path) => {
              // The innermost head group the row would land in.
              const headId = path.findLast(
                (step) => step.fieldKey === HEAD_GROUP_KEY
              )?.value;
              return headId ? createSheet.valuesForHead!(headId) : undefined;
            }
          : undefined
      }
      createVariants={createSheet?.variants}
      dialogForm={createSheet?.form ?? form}
      onCreateSubmit={
        createSheet
          ? createSheet.onSubmit
          : showCreateButton
            ? handleOnCreateSubmit
            : undefined
      }
      onRowClick={onRowClick}
      getRowHref={getRowHref}
      renderFormFields={() =>
        createSheet ? (
          createSheet.renderFields()
        ) : modalCreateData ? (
          <TC001Form payload={modalCreateData} />
        ) : (
          <TwinFormFields
            control={form.control}
            baseTwinClassId={baseTwinClassId}
          />
        )
      }
      modalTitle={
        createSheet
          ? createSheet.title
          : modalCreateData?.faceTwinCreate?.headerLabel
      }
      submitButtonLabel={modalCreateData?.faceTwinCreate?.saveButtonLabel}
    />
  );
}

function extractTwinFieldColumnsAndFilters({
  fields,
  enabledColumns,
  resourceNavigationEnabled,
  inlineEdit,
  onCellEdited,
}: {
  fields: TwinClassField[];
  enabledColumns: NonNullable<FaceWT001["columns"]>;
  resourceNavigationEnabled: boolean;
  inlineEdit: boolean;
  onCellEdited: () => void;
}): {
  supportedFields: TwinClassField[];
  columnEntries: [string, ColumnDef<Twin_DETAILED>][];
} {
  return fields.reduce<{
    supportedFields: TwinClassField[];
    columnEntries: [string, ColumnDef<Twin_DETAILED>][];
  }>(
    ({ supportedFields, columnEntries }, field) => {
      const column = enabledColumns.find(
        (col) => col.twinClassFieldId === field.id
      );

      if (
        isUndefined(column) ||
        isUndefined(field.id) ||
        isUndefined(field.key)
      ) {
        return { supportedFields, columnEntries };
      }

      columnEntries.push([
        field.id,
        {
          id: field.key,
          accessorFn: (row) => row.fields?.[field.key!] ?? null,
          // Numbers line up against the right edge.
          meta:
            field.descriptor?.fieldType === "numericFieldV1"
              ? { align: "right" }
              : undefined,
          // Dynamic fields are sortable on the v4 search via their
          // TwinClassFieldId (`field.id`).
          header: () => (
            <SortableHeader
              title={column.label ?? field.key!}
              sortField={field.id!}
            />
          ),
          cell: ({ row: { original } }) => {
            const twinField = original.fields?.[field.key!] as TwinFieldUI;
            if (isUndefined(twinField)) return "";

            const editable =
              inlineEdit &&
              (original.actions?.includes("EDIT") ?? false) &&
              isTwinFieldEditable(twinField) &&
              Boolean(twinField.descriptor);

            if (!editable) {
              if (isEmptyString(twinField.value)) return "";

              return (
                <TwinFieldEditor
                  id={twinField.id}
                  field={twinField}
                  twinId={original.id}
                  twin={original}
                  editable={false}
                  disabled={!resourceNavigationEnabled}
                  displayMode={column.displayMode}
                />
              );
            }

            return (
              // The cell is the field's editor: its clicks stay here and do
              // not open the row.
              <div onClick={(event) => event.stopPropagation()}>
                <TwinFieldEditor
                  // One editor open at a time across the whole table.
                  id={`${original.id}:${field.key}`}
                  field={twinField}
                  twinId={original.id}
                  twin={original}
                  editable
                  canUpdate
                  compact
                  disabled={!resourceNavigationEnabled}
                  displayMode={column.displayMode}
                  onSuccess={onCellEdited}
                  // Jira-style: an empty cell says what it takes.
                  placeholder={`Add ${lowerFirst(column.label || field.name || field.key!)}`}
                />
              </div>
            );
          },
        },
      ]);

      // TODO: remove supportedFields filter once the backend supports all field types for filtering
      const isSearchable =
        field.descriptor?.fieldType &&
        field.descriptor.fieldType in TWIN_CLASS_FIELD_TYPE_TO_SEARCH_PAYLOAD;

      if (isSearchable) {
        supportedFields.push(field);
      }

      return { supportedFields, columnEntries };
    },
    { supportedFields: [], columnEntries: [] }
  );
}

type FaceColumn = NonNullable<FaceWT001["columns"]>[number];

/**
 * A face column's visibility: SHOW (on by default), HIDE (off by default, in
 * the column manager) or PIN (always on, stuck to the left edge). A face that
 * predates `visibility` still says it with `showByDefault`.
 */
function getColumnVisibility(
  column: FaceColumn
): NonNullable<FaceColumn["visibility"]> {
  return column.visibility ?? (column.showByDefault ? "SHOW" : "HIDE");
}

/**
 * "Actual end" → "actual end", for "Add actual end"; an abbreviation ("ID",
 * "SKU") keeps its case.
 */
function lowerFirst(text: string) {
  if (/^\p{Lu}{2}/u.test(text)) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}
