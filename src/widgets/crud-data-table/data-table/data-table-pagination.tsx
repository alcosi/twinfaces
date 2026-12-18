import { Table } from "@tanstack/react-table";
import {
  AlignJustify,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Files,
  Layers3,
} from "lucide-react";
import { ElementType, useEffect, useState } from "react";

import { PaginationV1 } from "@/shared/api";
import { cn } from "@/shared/libs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import { Button } from "@/shared/ui/button";

type DataTablePaginationState = {
  pageIndex: number;
  rangeStart: number;
  rangeEnd: number;
};

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  pageSizes: number[];
  pageState: PaginationV1;
}

export function DataTablePagination<TData>({
  table,
  pageSizes,
  pageState: { offset = 0, limit = 0, total = 0 },
}: DataTablePaginationProps<TData>) {
  const [state, setState] = useState<DataTablePaginationState>({
    pageIndex: 0,
    rangeStart: 0,
    rangeEnd: 0,
  });

  useEffect(() => {
    const pageIndex = limit === 0 ? 0 : Math.floor(offset / limit) + 1;
    const rangeStart = total === 0 ? 0 : (pageIndex - 1) * limit + 1;
    const rangeEnd = limit === 0 ? 0 : Math.min(rangeStart + limit - 1, total);

    setState({ pageIndex, rangeStart, rangeEnd });
  }, [offset, limit, total]);

  return (
    <div className="flex items-center justify-between px-2">
      {table.options.enableRowSelection && (
        <div className="text-muted-foreground flex-1 text-sm">
          {table.getFilteredSelectedRowModel().rows.length} of {total} row(s)
          selected.
        </div>
      )}

      <div className="text-muted-foreground flex w-full flex-wrap items-center justify-end gap-x-[34px] gap-y-2 text-base">
        <div className="flex items-center gap-2">
          <AlignJustify className="h-5 w-5" />
          <span>
            {state.rangeStart} - {state.rangeEnd} of {total}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Layers3 className="h-5 w-5" />
          <Select
            value={`${limit}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value));
            }}
          >
            <SelectTrigger className="h-[39px] w-[85px] rounded-lg text-base text-[#6b7280] [&>svg]:text-[#a1a1aa] [&>svg]:opacity-100">
              <SelectValue placeholder={limit} />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizes.map((pageSize) => (
                <SelectItem
                  className="text-muted-foreground"
                  key={pageSize}
                  value={`${pageSize}`}
                >
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Files className="h-5 w-5" />
          <span>
            {state.pageIndex} of {table.getPageCount()}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <PageButton
            className="hidden lg:flex"
            label="Go to first page"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            Icon={ChevronsLeft}
          />
          <PageButton
            label="Go to previous page"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            Icon={ChevronLeft}
          />
          <PageButton
            label="Go to next page"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            Icon={ChevronRight}
          />
          <PageButton
            className="hidden lg:flex"
            label="Go to last page"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
            Icon={ChevronsRight}
          />
        </div>
      </div>
    </div>
  );
}

/** 39px square page step; disabled steps fade to the soft divider colour. */
function PageButton({
  label,
  Icon,
  onClick,
  disabled,
  className,
}: {
  label: string;
  Icon: ElementType;
  onClick: () => void;
  disabled: boolean;
  className?: string;
}) {
  return (
    <Button
      variant="outline"
      className={cn(
        "text-muted-foreground size-[39px] p-0 disabled:opacity-100",
        "disabled:border-divider disabled:text-icon-disabled",
        className
      )}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="sr-only">{label}</span>
      <Icon className="h-5 w-5" />
    </Button>
  );
}
