import { flexRender, useReactTable } from "@tanstack/react-table";
import { Row } from "@tanstack/table-core";
import { Column } from "@tanstack/table-core";
import { ChevronDown, ChevronRight } from "lucide-react";
import React, {
  CSSProperties,
  ReactNode,
  useLayoutEffect,
  useRef,
} from "react";

import { cn, isEmptyArray, isPopulatedArray } from "@/shared/libs";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

import { DataTableRow } from "../types";
import { HeaderLabel } from "./header-label";
import { RowContextMenu } from "./row-context-menu";

type GridTable<TData> = ReturnType<typeof useReactTable<TData>>;

function getStickyActionsClass(columnId: string, type: "head" | "cell") {
  if (columnId !== "actions") return undefined;

  return cn(
    // Fixed-width, right-pinned column. The header is also pinned to the top
    // (`top-0`) so it stays a sticky top-right corner. The header cell sits
    // at z-30 (above the z-20 <thead>), while body action cells stay at z-10
    // — below the header row so table content can't scroll over the
    // column-manager control, but above the non-sticky body cells.
    "sticky right-0 w-14 min-w-14 max-w-14",
    type === "head" ? "top-0 z-30 bg-brand-soft" : "z-10 bg-background"
  );
}

/**
 * Left-pinned columns (`meta.pinned`) come first and stick to the left edge
 * while the table scrolls sideways. Their offsets depend on the widths of the
 * pinned columns before them, which only the rendered header knows: it
 * measures them and publishes the offsets as CSS variables on the <table>,
 * which every pinned cell — grouped rows included — reads.
 */
function isPinned<TData>(column: Column<TData>) {
  return column.columnDef.meta?.pinned === true;
}

function getPinnedProps<TData>(
  columns: Column<TData>[],
  index: number,
  type: "head" | "cell"
): { className?: string; style?: CSSProperties } {
  const column = columns[index];
  if (!column || !isPinned(column)) return {};

  const next = columns[index + 1];
  const isLast = !next || !isPinned(next);

  return {
    className: cn(
      "sticky",
      type === "head" ? "top-0 z-30 bg-brand-soft" : "z-10 bg-background",
      // A hairline marks where the scrolling part slides under.
      isLast && "shadow-[inset_-1px_0_0_var(--color-border)]"
    ),
    style: { left: `var(--pin-left-${index}, 0px)` },
  };
}

/** Measures the pinned header cells and publishes their left offsets. */
function usePinnedOffsets(
  theadRef: React.RefObject<HTMLTableSectionElement | null>,
  pinnedKey: string
) {
  useLayoutEffect(() => {
    const thead = theadRef.current;
    const tableEl = thead?.closest("table");
    if (!thead || !tableEl || !pinnedKey) return;

    const cells = Array.from(
      thead.querySelectorAll<HTMLElement>("th[data-pinned]")
    );

    function update() {
      let left = 0;
      cells.forEach((cell, index) => {
        tableEl!.style.setProperty(`--pin-left-${index}`, `${left}px`);
        left += cell.getBoundingClientRect().width;
      });
    }

    update();
    const observer = new ResizeObserver(update);
    cells.forEach((cell) => observer.observe(cell));
    return () => observer.disconnect();
  }, [theadRef, pinnedKey]);
}

/**
 * The sticky header of the table view. Shared with the grouped table, which
 * renders its rows group by group under the same header.
 */
export function DataTableGridHeader<TData extends DataTableRow<TData>>({
  table,
  columnManager,
}: {
  table: GridTable<TData>;
  columnManager?: ReactNode;
}) {
  const theadRef = useRef<HTMLTableSectionElement>(null);
  const leafColumns = table.getVisibleLeafColumns();
  const pinnedKey = leafColumns
    .filter(isPinned)
    .map((column) => column.id)
    .join("|");
  usePinnedOffsets(theadRef, pinnedKey);

  return (
    <TableHeader
      ref={theadRef}
      className="[&_tr]:bg-brand-soft sticky top-0 z-20 [&_tr]:border-b-0"
    >
      {table.getHeaderGroups().map((headerGroup) => (
        <TableRow key={headerGroup.id}>
          {headerGroup.headers.map((header, index) => {
            const isActions = header.column.id === "actions";
            const pinned = getPinnedProps(leafColumns, index, "head");

            return (
              <TableHead
                key={header.id}
                data-pinned={pinned.style ? "" : undefined}
                style={pinned.style}
                className={cn(
                  pinned.className,
                  getStickyActionsClass(header.column.id, "head"),
                  header.column.columnDef.meta?.align === "right" &&
                    "text-right"
                )}
              >
                {isActions && columnManager ? (
                  // Jira-style: the actions column header hosts the
                  // column-visibility control instead of a text label.
                  <div className="flex justify-end">{columnManager}</div>
                ) : (
                  !header.isPlaceholder && (
                    <HeaderLabel align={header.column.columnDef.meta?.align}>
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                    </HeaderLabel>
                  )
                )}
              </TableHead>
            );
          })}
        </TableRow>
      ))}
    </TableHeader>
  );
}

/** A single, non-grouped row of the table view. */
export function DataTableGridRow<TData extends DataTableRow<TData>>({
  row,
  onRowClick,
  getRowHref,
  firstCellStyle,
}: {
  row: Row<TData>;
  onRowClick?: (row: TData) => void;
  getRowHref?: (row: TData) => string | undefined;
  /** Extra style of the row's first cell — e.g. the indent of a nested row. */
  firstCellStyle?: CSSProperties;
}) {
  return (
    <RowContextMenu href={getRowHref?.(row.original)}>
      <TableRow
        role={onRowClick ? "button" : undefined}
        data-state={row.getIsSelected() ? "selected" : undefined}
        onClick={() => onRowClick?.(row.original)}
        className={cn(onRowClick && "cursor-pointer", "group")}
      >
        {row.getVisibleCells().map((cell, index, cells) => {
          const pinned = getPinnedProps(
            cells.map((c) => c.column),
            index,
            "cell"
          );

          return (
            <TableCell
              key={cell.id}
              style={{
                ...pinned.style,
                ...(index === 0 ? firstCellStyle : {}),
              }}
              className={cn(
                pinned.className,
                getStickyActionsClass(cell.column.id, "cell"),
                cell.column.columnDef.meta?.align === "right" && "text-right",
                // The sticky actions cell keeps an opaque base so scrolled
                // content can't show through it. The row-hover tint is layered
                // via an overlay (instead of a semi-transparent cell bg) so it
                // doesn't double up over the row's own hover background and the
                // column stays seamless with the rest of the row.
                (cell.column.id === "actions" || pinned.style) &&
                  onRowClick &&
                  "before:bg-muted/50 before:pointer-events-none before:absolute before:inset-0 before:opacity-0 group-hover:before:opacity-100"
              )}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </TableCell>
          );
        })}
      </TableRow>
    </RowContextMenu>
  );
}

/**
 * Renders a horizontal table with expandable rows.
 */
export function DataTableGrid<TData extends DataTableRow<TData>>({
  table,
  onRowClick,
  getRowHref,
  columnManager,
}: {
  table: GridTable<TData>;
  onRowClick?: (row: TData) => void;
  getRowHref?: (row: TData) => string | undefined;
  columnManager?: ReactNode;
}) {
  function renderRow(row: Row<TData>) {
    return (
      <DataTableGridRow
        row={row}
        onRowClick={onRowClick}
        getRowHref={getRowHref}
      />
    );
  }

  // Render a “group” header row, plus its child if expanded
  function renderExpandableRows(row: Row<TData>) {
    const groupByCell = row.getVisibleCells().find((c) => c.getValue());
    return (
      <React.Fragment key={row.id}>
        <TableRow
          data-state={row.getIsSelected() ? "selected" : undefined}
          onClick={() => onRowClick?.(row.original)}
          className={cn(onRowClick && "cursor-pointer", "bg-accent")}
        >
          <TableCell colSpan={row.getVisibleCells().length}>
            <div className="inline-flex items-center font-semibold">
              <button
                className="pointer me-2"
                onClick={row.getToggleExpandedHandler()}
              >
                {row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}
              </button>
              {groupByCell &&
                flexRender(
                  groupByCell.column.columnDef.cell,
                  groupByCell.getContext()
                )}
            </div>
          </TableCell>
        </TableRow>

        {row.getParentRow()?.getIsExpanded() ? renderRow(row) : null}
      </React.Fragment>
    );
  }

  // Builds the full list of <TableRow> (including expandable or normal)
  function renderTableBodyRows() {
    const rows = table.getRowModel().rows;

    if (isEmptyArray(rows)) {
      return (
        <TableRow>
          <TableCell
            colSpan={table.getVisibleLeafColumns().length}
            className="text-muted-foreground h-24 text-center"
          >
            No results.
          </TableCell>
        </TableRow>
      );
    }

    return rows.map((row) =>
      isPopulatedArray(row.subRows) ? (
        renderExpandableRows(row)
      ) : (
        <React.Fragment key={row.id}>{renderRow(row)}</React.Fragment>
      )
    );
  }

  return (
    <table className="w-full caption-bottom text-sm">
      <DataTableGridHeader table={table} columnManager={columnManager} />
      <TableBody>{renderTableBodyRows()}</TableBody>
    </table>
  );
}
