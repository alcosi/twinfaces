import { ChartPie, Grid3x3, RefreshCw, Search } from "lucide-react";
import { ForwardedRef, useCallback, useEffect } from "react";

import { AutoFormValueInfo } from "@/components/auto-field";

import { SortV1 } from "@/shared/api";
import { debounce, fixedForwardRef, isPopulatedArray } from "@/shared/libs";
import { Input, RowsIcon } from "@/shared/ui";
import { Button } from "@/shared/ui/button";

import { DataTableHandle, DataTableProps, DataTableRow } from "../data-table";
import { TableGroupField } from "../grouped-table";
import { safeRefresh, safeResetPage } from "../helpers";
import { useViewSettings } from "../hooks";
import { CreateVariant, ToolbarCreateButton } from "./create-button";
import { FiltersSidebar } from "./filters-sidebar";
import { GroupByButton } from "./group-by-button";
import { GroupFieldsPopover } from "./group-fields-popover";
import { SortControl, SortableFieldOption } from "./sort-control";
import { ViewMode, ViewModeOption, ViewModeToggle } from "./view-mode-toggle";

export type TableViewState = {
  query: string;
  filters: Record<string, unknown>;
  visibleKeys: string[];
  orderKeys: string[];
  groupByKey?: string;
  /** Server-side group levels of the table view, outermost first. */
  groupFieldKeys?: string[];
  layoutMode: "grid" | "list";
  sort?: SortV1;
  /**
   * Columns pinned to the left, in no particular order (the column order
   * applies). Absent: the table's own preset (`meta.pinned`).
   */
  pinnedKeys?: string[];
  /** Column widths the user dragged, by column id, in pixels. */
  columnWidths?: Record<string, number>;
};

export type TableViewStateUpdate = Partial<Omit<TableViewState, "filters">> & {
  filters?: Record<string, unknown> | null;
};

export type CrudDataTableHeaderProps = {
  title?: string;
  search?: {
    enabled?: boolean;
    placeholder?: string;
  };
  filters?: {
    filtersInfo: Record<string, AutoFormValueInfo>;
  };
  hideRefresh?: boolean;
  /** Whether the table/pie-chart view toggle is available. */
  chartViewEnabled?: boolean;
  /** Whether the pie-chart breakdown view is currently active. */
  chartMode?: boolean;
  onChartModeChange?: (mode: boolean) => void;
  /** Re-fetch the chart dataset (used by the refresh button while in chart mode). */
  onChartRefresh?: () => void;
  /** Opens the create sheet, from the picked variant when there are several. */
  onCreateClick?: (variant?: CreateVariant) => void;
  /** Several things to create: "+" asks which one first. */
  createVariants?: CreateVariant[];
  onViewSettingsChange?: (data: TableViewState) => void;
  /**
   * When provided, a toolbar sort dropdown is rendered. Use this for layouts
   * without clickable column headers (the card view) so the dataset can still
   * be sorted. Drives the same sort state as {@link SortableHeader}.
   */
  sortableFields?: SortableFieldOption[];
  /** Initial layout when nothing is persisted yet. Defaults to "grid". */
  defaultLayoutMode?: "grid" | "list";
  /** Hide the table (grid) view option — e.g. for a card-only dataset. */
  disableGridView?: boolean;
  /**
   * Fields the table view can be grouped by on the server. Enables the
   * "Group" control of the table view.
   */
  groupFields?: TableGroupField[];
  /**
   * Group levels applied until the user picks their own. Must match the
   * table's: the header pushes its state to the table on mount, so without it
   * the default grouping is overwritten with none.
   */
  defaultGroupFieldKeys?: string[];
};

type Props<
  TData extends DataTableRow<TData>,
  TValue,
> = CrudDataTableHeaderProps & {
  columns: DataTableProps<TData, TValue>["columns"];
  defaultVisibleColumns?: DataTableProps<TData, TValue>["columns"];
  orderedColumns?: DataTableProps<TData, TValue>["columns"];
  groupableColumns?: DataTableProps<TData, TValue>["columns"];
};

function CrudDataTableHeaderComponent<
  TData extends DataTableRow<TData>,
  TValue,
>(
  {
    title,
    search,
    hideRefresh,
    filters,
    columns,
    defaultVisibleColumns,
    orderedColumns,
    groupableColumns,
    chartViewEnabled,
    chartMode,
    onChartModeChange,
    onChartRefresh,
    onCreateClick,
    createVariants,
    onViewSettingsChange,
    sortableFields,
    defaultLayoutMode,
    disableGridView,
    groupFields,
    defaultGroupFieldKeys,
  }: Props<TData, TValue>,
  tableRef: ForwardedRef<DataTableHandle>
) {
  // Must resolve to the same storage key as the table's own call in
  // CrudDataTable — the two share one entry through `onViewSettingsChange`.
  const { viewSettings, updateViewSettings } = useViewSettings({
    defaultVisibleColumns,
    orderedColumns,
    columns,
    defaultLayoutMode,
    title,
    defaultGroupFieldKeys,
  });

  const debouncedUpdate = useCallback(
    debounce(
      (updates: TableViewStateUpdate) => updateViewSettings(updates),
      150
    ),
    []
  );

  useEffect(() => {
    onViewSettingsChange?.(viewSettings);
  }, [viewSettings, onViewSettingsChange]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    safeResetPage(tableRef);
  };

  // Table / card / pie-chart switcher. The chart segment only appears when a
  // chart breakdown is configured for this table.
  const viewModeOptions: ViewModeOption[] = [
    ...(disableGridView
      ? []
      : [{ value: "grid" as const, label: "Table view", icon: Grid3x3 }]),
    { value: "list", label: "Card view", icon: RowsIcon },
    ...(chartViewEnabled
      ? [{ value: "chart" as const, label: "Pie charts", icon: ChartPie }]
      : []),
  ];

  const currentViewMode: ViewMode = chartMode
    ? "chart"
    : viewSettings.layoutMode;

  const handleViewModeChange = (mode: ViewMode) => {
    if (mode === "chart") {
      onChartModeChange?.(true);
      return;
    }
    if (chartMode) onChartModeChange?.(false);
    updateViewSettings({ layoutMode: mode });
  };

  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        {title && (
          <h2 className="text-muted-foreground truncate text-xl leading-9 font-normal">
            {title}
          </h2>
        )}
        {search?.enabled && (
          <form className="flex flex-row gap-1" onSubmit={handleSearch}>
            <Input
              placeholder={search.placeholder ?? "Search..."}
              value={viewSettings.query}
              onChange={(e) => debouncedUpdate({ query: e.target.value })}
              className="h-10 max-w-sm"
            />
            <Button variant="outline" size="toolbar" type="submit">
              <Search />
            </Button>
          </form>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-4">
        {!hideRefresh && (
          <Button
            variant="outline"
            size="toolbar"
            title="Refresh"
            onClick={() =>
              chartMode ? onChartRefresh?.() : safeRefresh(tableRef)
            }
          >
            <RefreshCw />
          </Button>
        )}

        {filters && (
          <FiltersSidebar
            filtersInfo={filters.filtersInfo}
            filters={viewSettings.filters}
            onChange={async (values) => debouncedUpdate({ filters: values })}
          />
        )}

        {/* Sort dropdown for the card view only: it has no clickable column
            headers, while the table view sorts via its headers and the chart
            view has no meaningful sort. */}
        {currentViewMode === "list" && isPopulatedArray(sortableFields) && (
          <SortControl
            fields={sortableFields}
            sort={viewSettings.sort}
            onSortChange={(sort) => updateViewSettings({ sort })}
          />
        )}

        {/* Server-side grouping belongs to the table view: cards have no
            rows to nest and the chart view groups on its own. */}
        {currentViewMode === "grid" && isPopulatedArray(groupFields) && (
          <GroupFieldsPopover
            fields={groupFields}
            value={viewSettings.groupFieldKeys ?? []}
            onChange={(groupFieldKeys) =>
              updateViewSettings({ groupFieldKeys })
            }
          />
        )}

        {/* Table-only controls are hidden while the chart breakdown is active */}
        {!chartMode &&
          !isPopulatedArray(groupFields) &&
          isPopulatedArray(groupableColumns) && (
            <GroupByButton
              columns={groupableColumns}
              onGroupByChange={(groupByKey) => debouncedUpdate({ groupByKey })}
            />
          )}

        <ViewModeToggle
          value={currentViewMode}
          options={viewModeOptions}
          onChange={handleViewModeChange}
        />

        {onCreateClick && (
          <ToolbarCreateButton
            variants={createVariants}
            onCreate={onCreateClick}
          />
        )}
      </div>
    </div>
  );
}

export const CrudDataTableHeader = fixedForwardRef(
  CrudDataTableHeaderComponent
);
