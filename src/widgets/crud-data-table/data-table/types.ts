import { ColumnDef, PaginationState, RowData } from "@tanstack/react-table";
import { ReactNode } from "react";

import { PagedResponse, SortV1 } from "@/shared/api";
import { Identifiable } from "@/shared/libs";
import { EntityCardHeaderProps } from "@/shared/ui/entity-card";

/**
 * The header of a row's card in the card ("list") layout, and the columns it
 * already shows — those are left out of the card's body rather than repeated.
 */
export type DataTableCardHeader<TData> = {
  get: (row: TData) => Omit<EntityCardHeaderProps, "actions" | "href">;
  /** Ids of the columns the header stands in for. */
  columnIds?: string[];
};

export type DataTableHandle = {
  refresh: () => void;
  resetPage: () => void;
  // getFilterValues: () => PaginatedTableFilterValues | undefined;
  // setFilterValues: (values?: PaginatedTableFilterValues) => any;
};

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Numbers sit against the right edge, header and cells alike. */
    align?: "right";
    /**
     * Pinned to the left edge: always shown, first, and it stays in place
     * while the table scrolls sideways. On a column definition it is the
     * preset; the user can pin and unpin in the column manager.
     */
    pinned?: boolean;
  }
}

export interface DataTableRow<TData> extends Object, Identifiable {
  subRows?: TData[];
  [key: string]: any; // Allow indexing by string
}

export type DataTableProps<TData extends DataTableRow<TData>, TValue> = {
  columns: ColumnDef<TData, TValue>[];
  getRowId: (row: TData, index: number) => string;
  fetcher: (pagination: PaginationState) => Promise<PagedResponse<TData>>;
  disablePagination?: boolean;
  pageSizes?: number[];
  onFetchError?: (e: Error) => void;
  onRowClick?: (row: TData) => void;
  /**
   * Returns the detail-page URL for a row. When it resolves to a string, the
   * row gets a right-click context menu with "Open in new tab". Left-click
   * navigation is unaffected (still driven by `onRowClick` / the default).
   */
  getRowHref?: (row: TData) => string | undefined;
  layoutMode?: "grid" | "list";
  sort?: SortV1;
  onSortChange?: (sort: SortV1 | undefined) => void;
  /**
   * Jira-style column-visibility control rendered inside the sticky actions
   * column header (grid view only). When omitted, the actions header falls
   * back to its normal label.
   */
  columnManager?: ReactNode;
  /**
   * Custom renderer for a single row in the card ("list") layout. When
   * provided, the list view renders this instead of the generic
   * column-derived card — letting a consumer show a rich, bespoke card (e.g.
   * a comment bubble) while keeping the shared toolbar, sorting, paging and
   * pie-chart view. Ignored in the grid (table) layout.
   */
  renderListItem?: (row: TData) => ReactNode;
  /**
   * Gives every card of the card layout an entity card header — icon, title,
   * subtitle — with the row's actions menu in its corner. Without it, a card
   * is just the row's columns as fields.
   */
  cardHeader?: DataTableCardHeader<TData>;
};
