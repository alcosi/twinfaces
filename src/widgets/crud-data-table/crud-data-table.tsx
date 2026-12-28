"use client";

// TODO: Refactor CrudDataTableHeader to Decouple Modal from Create Action
// Jira: https://alcosi.atlassian.net/browse/TWINFACES-593
// This component currently forces the use of a modal for the "create" flow.
// It should be refactored to allow consumers to define custom create behavior
// (e.g., opening a modal, navigating to a page, showing a drawer, etc.).
import { PaginationState } from "@tanstack/table-core";
import { Plus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  ForwardedRef,
  ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { UseFormReturn } from "react-hook-form";

import { PagedResponse, SortV1 } from "@/shared/api";
import {
  PermissionScopeProvider,
  cn,
  fixedForwardRef,
  isPopulatedArray,
  usePermissionsAccess,
} from "@/shared/libs";
import { Button } from "@/shared/ui";

import {
  ChartGrouping,
  GroupableField,
  TableChartView,
  buildChartData,
} from "./chart-view";
import { CHART_FETCH_LIMIT, DEFAULT_PAGE_SIZES } from "./constans";
import {
  ColumnWidthsProvider,
  DataTable,
  DataTableHandle,
  DataTableProps,
  DataTableRow,
} from "./data-table";
import { CrudDataTableDialog, CrudDataTableDialogRef } from "./dialog";
import { GroupPathStep, GroupedTable, TableGrouping } from "./grouped-table";
import {
  CreateButton,
  CreateVariant,
  CrudDataTableHeader,
  CrudDataTableHeaderProps,
  TableViewState,
} from "./header";
import {
  ColumnManagerPopover,
  ColumnState,
} from "./header/column-manger-popover";
import { getColumnKey, getColumnLabel, groupDataByKey } from "./helpers";
import { useViewSettings } from "./hooks";

/** Active query/filters/sort, forwarded to server-side chart grouping builders. */
export type ChartDataContext = {
  search?: string;
  filters: Record<string, unknown>;
  sort?: SortV1;
};

type CrudDataTableProps<
  TData extends DataTableRow<TData>,
  TValue,
> = CrudDataTableHeaderProps &
  Omit<DataTableProps<TData, TValue>, "fetcher" | "getRowId"> & {
    className?: string;
    defaultVisibleColumns?: DataTableProps<TData, TValue>["columns"];
    orderedColumns?: DataTableProps<TData, TValue>["columns"];
    groupableColumns?: DataTableProps<TData, TValue>["columns"];
    /**
     * Client-side pie-chart breakdown: fields are grouped over the fetched
     * dataset. Enables the chart toggle.
     */
    groupableFields?: GroupableField<TData>[];
    /**
     * Server-side pie-chart breakdown: builds groupings from the active
     * filters (e.g. via a dedicated "count" endpoint). Enables the chart
     * toggle. Takes precedence over `groupableFields` when provided.
     */
    chartGroupings?: (context: ChartDataContext) => ChartGrouping[];
    /**
     * Server-side, multi-level grouping of the table view. Enables the "Group"
     * control; while any group field is selected, the table is rendered group
     * by group, loading rows as it scrolls instead of by page.
     */
    grouping?: TableGrouping<TData>;
    /**
     * Keys of `grouping.fields` the table is grouped by until the user changes
     * it; also the charts the pie-chart view opens with.
     */
    defaultGroupFieldKeys?: string[];
    /** Opens on the pie-chart view (when a chart breakdown is available). */
    defaultChartMode?: boolean;
    dialogForm?: UseFormReturn<any>;
    onCreateSubmit?: (values: any) => Promise<void>;
    renderFormFields?: () => ReactNode;
    // === Overridden ===
    fetcher: (
      pagination: PaginationState,
      filters: { search?: string; filters: { [key: string]: any } },
      sort?: SortV1
    ) => Promise<PagedResponse<TData>>;
    getRowId: (row: TData) => string;
    modalTitle?: string;
    submitButtonLabel?: string;
    /**
     * Route segment used to resolve permission prefixes (a key from
     * CORE_ROUTE_PERMISSION_PREFIX_MAP, e.g. "fields"). Pass this when the table
     * is rendered outside its own route — e.g. embedded as a tab in another
     * entity's page — so CREATE/UPDATE checks resolve the correct permission
     * instead of falling back to the parent route's pathname.
     */
    permissionSegment?: string;
    /**
     * Opts out of row-level navigation entirely — no pointer cursor, no button
     * role, no "Open in new tab". Only the interactive cell content (resource
     * links, in-place editors) reacts to clicks. Use it for tables whose rows
     * are not resources of the current route, where the default
     * `<pathname>/<rowId>` target would lead nowhere.
     */
    disableRowClick?: boolean;
    /**
     * Values a new row created inside a group starts from (e.g. that group's
     * head); undefined where a group offers no create. Shown as "+" on the
     * group rows of the grouped view, behind the same CREATE permission.
     */
    getCreateValuesForGroup?: (
      path: GroupPathStep[]
    ) => Record<string, unknown> | undefined;
    /**
     * Several things the create can make: "+" (the toolbar's and a group's)
     * asks which one first, then opens the sheet from its values.
     */
    createVariants?: CreateVariant[];
  };

export const CrudDataTable = fixedForwardRef(CrudDataTableInternal);

function CrudDataTableInternal<TData extends DataTableRow<TData>, TValue>(
  {
    className,
    fetcher,
    dialogForm,
    onCreateSubmit,
    renderFormFields,
    onRowClick,
    pageSizes = DEFAULT_PAGE_SIZES,
    permissionSegment,
    disableRowClick,
    grouping,
    defaultGroupFieldKeys,
    ...props
  }: CrudDataTableProps<TData, TValue>,
  ref: ForwardedRef<DataTableHandle>
) {
  const router = useRouter();
  const pathname = usePathname();
  const { canForCurrentRoute } = usePermissionsAccess();
  const canCreate = canForCurrentRoute("CREATE", {
    segment: permissionSegment,
  });

  const { viewSettings, updateViewSettings } = useViewSettings({
    defaultVisibleColumns: props.defaultVisibleColumns,
    orderedColumns: props.orderedColumns,
    columns: props.columns,
    defaultLayoutMode: props.defaultLayoutMode,
    title: props.title,
    defaultGroupFieldKeys,
  });

  // Stable identity: the header pushes its state through this on every change,
  // and it is a dependency of the header's effect — an inline function here
  // would retrigger that effect every render and loop indefinitely.
  const handleHeaderViewSettingsChange = useCallback(
    (settings: TableViewState) =>
      // Column visibility/order is owned here (driven by the column manager in
      // the actions header), so only adopt the header-owned fields and never
      // let the header overwrite the column selection.
      updateViewSettings({
        query: settings.query,
        filters: settings.filters,
        groupByKey: settings.groupByKey,
        groupFieldKeys: settings.groupFieldKeys,
        layoutMode: settings.layoutMode,
        sort: settings.sort,
      }),
    [updateViewSettings]
  );

  const columnWidths = viewSettings.columnWidths;
  const handleColumnWidthChange = useCallback(
    (columnId: string, width: number | undefined) => {
      const next = { ...columnWidths };
      if (width === undefined) delete next[columnId];
      else next[columnId] = width;
      updateViewSettings({ columnWidths: next });
    },
    [columnWidths, updateViewSettings]
  );

  const tableRef = useRef<DataTableHandle>(null);
  const dialogRef = useRef<CrudDataTableDialogRef>(null);
  const isFirstViewSettingsSync = useRef(true);
  const isFirstGroupBySync = useRef(true);
  const isFirstSortSync = useRef(true);

  const [chartMode, setChartMode] = useState(props.defaultChartMode ?? false);
  const [chartRefreshSignal, setChartRefreshSignal] = useState(0);

  // Loads the full filtered dataset once and shares the in-flight promise
  // across all client-side groupings. A fresh cache is created whenever the
  // active query/filters/sort (or a manual refresh) change.
  const loadRowsOnce = useMemo(() => {
    let promise: Promise<TData[]> | null = null;
    return () => {
      if (!promise) {
        promise = fetcher(
          { pageIndex: 0, pageSize: CHART_FETCH_LIMIT },
          { search: viewSettings.query, filters: viewSettings.filters },
          viewSettings.sort
        ).then((response) => response.data);
      }
      return promise;
    };
  }, [
    fetcher,
    viewSettings.query,
    viewSettings.filters,
    viewSettings.sort,
    chartRefreshSignal,
  ]);

  // Unify the two breakdown modes into a single list of chart groupings.
  const chartGroupings = useMemo<ChartGrouping[]>(() => {
    if (props.chartGroupings) {
      return props.chartGroupings({
        search: viewSettings.query,
        filters: viewSettings.filters,
        sort: viewSettings.sort,
      });
    }

    if (isPopulatedArray(props.groupableFields)) {
      return props.groupableFields.map((field) => ({
        key: field.key,
        label: field.label,
        // Client-side grouping aggregates the whole in-memory dataset, so the
        // total is known up front; slice it to honour the chart view's paging.
        load: async ({ offset, limit }) => {
          const all = buildChartData(await loadRowsOnce(), field);
          return { data: all.slice(offset, offset + limit), total: all.length };
        },
      }));
    }

    return [];
  }, [
    props.chartGroupings,
    props.groupableFields,
    loadRowsOnce,
    viewSettings.query,
    viewSettings.filters,
    viewSettings.sort,
  ]);

  const hasChartView = isPopulatedArray(chartGroupings);

  // Selected levels the grouping still knows — a stored key may outlive the
  // field it named.
  const activeGroupFieldKeys = useMemo(
    () =>
      (viewSettings.groupFieldKeys ?? []).filter((key) =>
        grouping?.fields.some((field) => field.key === key)
      ),
    [viewSettings.groupFieldKeys, grouping]
  );

  const isGrouped =
    Boolean(grouping) &&
    viewSettings.layoutMode === "grid" &&
    isPopulatedArray(activeGroupFieldKeys);

  const groupingContext = useMemo<ChartDataContext>(
    () => ({
      search: viewSettings.query,
      filters: viewSettings.filters,
      sort: viewSettings.sort,
    }),
    [viewSettings.query, viewSettings.filters, viewSettings.sort]
  );

  useImperativeHandle(ref, () => tableRef.current!, [tableRef]);

  useEffect(() => {
    if (isFirstViewSettingsSync.current) {
      isFirstViewSettingsSync.current = false;
      return;
    }

    tableRef.current?.resetPage();
  }, [viewSettings.query, viewSettings.filters]);

  useEffect(() => {
    if (isFirstGroupBySync.current) {
      isFirstGroupBySync.current = false;
      return;
    }

    tableRef.current?.refresh();
  }, [viewSettings.groupByKey]);

  useEffect(() => {
    if (isFirstSortSync.current) {
      isFirstSortSync.current = false;
      return;
    }

    tableRef.current?.resetPage();
  }, [viewSettings.sort]);

  const fetchWrapper = async (pagination: PaginationState) => {
    try {
      const response = await fetcher(
        pagination,
        {
          search: viewSettings.query,
          filters: viewSettings.filters,
        },
        viewSettings.sort
      );

      if (viewSettings.groupByKey) {
        response.data = groupDataByKey(response.data, viewSettings.groupByKey);
      }

      return response;
    } catch (error) {
      console.error("Error in fetchWrapper:", error);
      throw error;
    }
  };

  // The actions column is handled separately from the data ("content")
  // columns: it always sits last (sticky), it is never user-hidden, and it
  // hosts the Jira-style column-visibility control in its header.
  const contentColumns = useMemo(
    () => props.columns.filter((col) => col.id !== "actions"),
    [props.columns]
  );

  // `meta.pinned` is only the table's preset: the user pins and unpins
  // columns in the column manager, like they show and hide them. A pinned
  // column is always shown, comes first and stays put on horizontal scroll.
  const presetPinnedKeys = useMemo(
    () => contentColumns.filter((col) => col.meta?.pinned).map(getColumnKey),
    [contentColumns]
  );
  const pinnedKeys = viewSettings.pinnedKeys ?? presetPinnedKeys;

  const actionsColumn = useMemo(
    () => props.columns.find((col) => col.id === "actions"),
    [props.columns]
  );

  // The column manager is offered whenever the table opts into configurable
  // columns. It is independent of permissions — it only toggles visibility.
  const hasColumnManager = isPopulatedArray(props.defaultVisibleColumns);

  const columnManager = useMemo(() => {
    if (!hasColumnManager) return undefined;

    return (
      <ColumnManagerPopover
        columns={contentColumns
          .map((column) => {
            const key = getColumnKey(column);
            const state: ColumnState = pinnedKeys.includes(key)
              ? "pinned"
              : viewSettings.visibleKeys.includes(key)
                ? "visible"
                : "hidden";
            return { id: key, name: getColumnLabel(column), state };
          })
          .sort(
            (a, b) =>
              // Pinned ones lead in the list as they do in the table.
              Number(b.state === "pinned") - Number(a.state === "pinned") ||
              viewSettings.orderKeys.indexOf(a.id) -
                viewSettings.orderKeys.indexOf(b.id)
          )}
        sortKeys={viewSettings.orderKeys}
        onStateChange={(key, state) => {
          const visible = viewSettings.visibleKeys.filter((k) => k !== key);
          const pinned = pinnedKeys.filter((k) => k !== key);
          updateViewSettings({
            // A pinned column counts as shown: unpinned, it stays in view.
            visibleKeys: state === "hidden" ? visible : [...visible, key],
            pinnedKeys: state === "pinned" ? [...pinned, key] : pinned,
          });
        }}
        onSortChange={(orderKeys) => updateViewSettings({ orderKeys })}
        onReset={() =>
          updateViewSettings({
            visibleKeys: props.defaultVisibleColumns!.map(getColumnKey),
            pinnedKeys: undefined,
          })
        }
      />
    );
  }, [
    hasColumnManager,
    contentColumns,
    pinnedKeys,
    viewSettings.visibleKeys,
    viewSettings.orderKeys,
    props.defaultVisibleColumns,
    updateViewSettings,
  ]);

  // Keep the actions column when it carries an action menu the user may use,
  // or when it needs to host the column manager. The menu cell itself is
  // permission-gated (rendered empty without CREATE), while the header (and
  // thus the column manager) is always shown.
  const enhancedActionsColumn = useMemo(() => {
    const needsActionsColumn =
      hasColumnManager || (Boolean(actionsColumn) && canCreate);
    if (!needsActionsColumn) return undefined;

    const base = actionsColumn ?? { id: "actions", header: "" };
    return {
      ...base,
      id: "actions",
      cell: canCreate && actionsColumn?.cell ? actionsColumn.cell : () => null,
    } as (typeof props.columns)[number];
  }, [hasColumnManager, actionsColumn, canCreate]);

  const visibleColumns = useMemo(() => {
    const byOrder = (a: (typeof contentColumns)[number], b: typeof a) =>
      viewSettings.orderKeys.indexOf(getColumnKey(a)) -
      viewSettings.orderKeys.indexOf(getColumnKey(b));
    // The grid reads `meta.pinned`: set it from the user's choice, which may
    // differ from the preset either way.
    const withPinned = (column: (typeof contentColumns)[number]) => {
      const pinned = pinnedKeys.includes(getColumnKey(column));
      return Boolean(column.meta?.pinned) === pinned
        ? column
        : { ...column, meta: { ...column.meta, pinned } };
    };

    const pinned = contentColumns
      .filter((column) => pinnedKeys.includes(getColumnKey(column)))
      .sort(byOrder);
    const rest = contentColumns.filter(
      (column) => !pinnedKeys.includes(getColumnKey(column))
    );
    const visibleContentColumns = [
      ...pinned,
      ...(isPopulatedArray(props.defaultVisibleColumns)
        ? rest
            .filter((column) =>
              viewSettings.visibleKeys.includes(getColumnKey(column))
            )
            .sort(byOrder)
        : rest),
    ].map(withPinned);

    return enhancedActionsColumn
      ? [...visibleContentColumns, enhancedActionsColumn]
      : visibleContentColumns;
  }, [
    viewSettings.visibleKeys,
    viewSettings.orderKeys,
    contentColumns,
    pinnedKeys,
    enhancedActionsColumn,
    props.defaultVisibleColumns,
  ]);

  const createVariants = props.createVariants;
  const handleOnCreateClick =
    onCreateSubmit && canCreate
      ? (variant?: CreateVariant) =>
          dialogRef.current?.open(
            variant?.values
              ? { ...dialogForm?.formState.defaultValues, ...variant.values }
              : undefined
          )
      : undefined;

  const getCreateValuesForGroup = props.getCreateValuesForGroup;
  const renderGroupActions = useMemo(() => {
    if (!onCreateSubmit || !canCreate || !getCreateValuesForGroup) {
      return undefined;
    }

    const groupVariants = createVariants?.filter(
      (variant) => variant.inGroups !== false
    );
    if (createVariants && groupVariants?.length === 0) return undefined;

    return function GroupCreateAction(path: GroupPathStep[]) {
      const values = getCreateValuesForGroup(path);
      if (!values) return null;

      return (
        <CreateButton
          variants={groupVariants}
          onCreate={(variant) =>
            dialogRef.current?.open({
              ...dialogForm?.formState.defaultValues,
              ...variant?.values,
              ...values,
            })
          }
          trigger={({ onClick }) => (
            <Button
              variant="ghost"
              size="iconSm"
              aria-label="Create in this group"
              title="Create in this group"
              className="text-brand-500 size-6"
              onClick={onClick}
            >
              <Plus className="size-4" />
            </Button>
          )}
        />
      );
    };
  }, [
    onCreateSubmit,
    canCreate,
    getCreateValuesForGroup,
    dialogForm,
    createVariants,
  ]);

  function handleOnRowClick(row: TData) {
    if (onRowClick) {
      return onRowClick(row);
    }

    const rowId = props.getRowId(row);
    const basePath = pathname.replace(/\/$/, "");

    router.push(`${basePath}/${rowId}`);
  }

  // URL used by the per-row "Open in new tab" context menu. Prefer an explicit
  // `getRowHref`; otherwise fall back to the default navigation target
  // (`<pathname>/<rowId>`) — but only when there is no custom `onRowClick`,
  // since a custom handler may navigate somewhere other than the current path.
  const resolveRowHref = disableRowClick
    ? undefined
    : (props.getRowHref ??
      (onRowClick
        ? undefined
        : (row: TData) =>
            `${pathname.replace(/\/$/, "")}/${props.getRowId(row)}`));

  const content = (
    <div className={cn("flex min-h-0 flex-1 flex-col py-4", className)}>
      <div className="shrink-0">
        <CrudDataTableHeader
          ref={tableRef}
          title={props.title}
          search={props.search}
          hideRefresh={props.hideRefresh}
          columns={props.columns}
          defaultVisibleColumns={props.defaultVisibleColumns}
          orderedColumns={props.orderedColumns}
          groupableColumns={props.groupableColumns}
          filters={props.filters}
          chartViewEnabled={hasChartView}
          chartMode={chartMode}
          onChartModeChange={setChartMode}
          onChartRefresh={() => setChartRefreshSignal((prev) => prev + 1)}
          onCreateClick={handleOnCreateClick}
          createVariants={createVariants}
          onViewSettingsChange={handleHeaderViewSettingsChange}
          sortableFields={props.sortableFields}
          defaultLayoutMode={props.defaultLayoutMode}
          disableGridView={props.disableGridView}
          groupFields={grouping?.fields}
          defaultGroupFieldKeys={defaultGroupFieldKeys}
        />
      </div>

      <ColumnWidthsProvider
        widths={columnWidths ?? {}}
        onWidthChange={handleColumnWidthChange}
      >
        {chartMode && hasChartView ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <TableChartView
              groupings={chartGroupings}
              refreshSignal={chartRefreshSignal}
              defaultSelectedKeys={defaultGroupFieldKeys}
            />
          </div>
        ) : isGrouped && grouping ? (
          <GroupedTable
            ref={tableRef}
            grouping={grouping}
            fieldKeys={activeGroupFieldKeys}
            context={groupingContext}
            columns={visibleColumns}
            getRowId={props.getRowId}
            onRowClick={disableRowClick ? undefined : handleOnRowClick}
            getRowHref={resolveRowHref}
            columnManager={columnManager}
            sort={viewSettings.sort}
            onSortChange={(s) => updateViewSettings({ sort: s })}
            renderGroupActions={renderGroupActions}
          />
        ) : (
          <DataTable
            ref={tableRef}
            {...props}
            columns={visibleColumns}
            fetcher={fetchWrapper}
            pageSizes={pageSizes}
            onRowClick={disableRowClick ? undefined : handleOnRowClick}
            getRowHref={resolveRowHref}
            layoutMode={viewSettings.layoutMode}
            sort={viewSettings.sort}
            onSortChange={(s) => updateViewSettings({ sort: s })}
            columnManager={columnManager}
          />
        )}
      </ColumnWidthsProvider>

      <CrudDataTableDialog
        ref={dialogRef}
        dialogForm={dialogForm}
        renderFormFields={renderFormFields}
        onCreateSubmit={onCreateSubmit}
        onSubmitSuccess={() => tableRef.current?.refresh()}
        title={props.modalTitle}
        submitButtonLabel={props.submitButtonLabel}
      />
    </div>
  );

  // Scope descendant permission checks (in-place UPDATE, row actions) to this
  // table's segment so they resolve the correct prefix when embedded as a tab.
  return permissionSegment ? (
    <PermissionScopeProvider segment={permissionSegment}>
      {content}
    </PermissionScopeProvider>
  ) : (
    content
  );
}
