"use client";

import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  WorklogSort,
  WorklogSortField,
  Worklog_DETAILED,
  formatWorklogDate,
  formatWorklogMinutes,
  useWorklogMutations,
  useWorklogSearchConfigured,
} from "@/entities/worklog";
import { useActionDialogs } from "@/features/ui/action-dialogs";
import { UserResourceLink } from "@/features/user/ui";
import { cn, isPopulatedString } from "@/shared/libs";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";

import { WorklogFormDialog } from "./worklog-form-dialog";

const PAGE_SIZE = 20;

// The configured search's own default; kept explicit so the header can show it.
const DEFAULT_SORT: WorklogSort = {
  sortField: "loggedAt",
  sortDirection: "ASC",
};

type Props = {
  title: string;
  twinId: string;
  worklogSearchId: string;
  worklogSearchParams?: Record<string, string>;
  alienUserSearchId?: string;
  alienUserSearchParams?: Record<string, string>;
  /** WORKLOG_ADD on the pointed twin. */
  canAdd: boolean;
  /** WORKLOG_ADD_ALIEN on the pointed twin: time can be logged for others. */
  canAddAlien: boolean;
};

type FormState = { open: boolean; worklog?: Worklog_DETAILED };

export function WT012Client({
  title,
  twinId,
  worklogSearchId,
  worklogSearchParams,
  alienUserSearchId,
  alienUserSearchParams,
  canAdd,
  canAddAlien,
}: Props) {
  const { searchWorklogsConfigured } = useWorklogSearchConfigured();
  const { deleteWorklog } = useWorklogMutations();
  const { confirm } = useActionDialogs();

  const [rows, setRows] = useState<Worklog_DETAILED[]>([]);
  const [total, setTotal] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [sort, setSort] = useState<WorklogSort>(DEFAULT_SORT);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [formState, setFormState] = useState<FormState>({ open: false });

  // The search context goes to the backend exactly as the config delivered it.
  const load = useCallback(
    async (page: number) => {
      setLoading(true);
      setFailed(false);
      try {
        const result = await searchWorklogsConfigured({
          searchId: worklogSearchId,
          params: worklogSearchParams,
          sorts: [sort],
          pagination: { pageIndex: page, pageSize: PAGE_SIZE },
        });
        setRows(result.data);
        setTotal(result.pagination.total ?? 0);
        setPageIndex(page);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    },
    [searchWorklogsConfigured, worklogSearchId, worklogSearchParams, sort]
  );

  useEffect(() => {
    load(0);
  }, [load]);

  // An entry may be logged for someone else only with WORKLOG_ADD_ALIEN, and
  // the candidates come from the configured user search.
  const alienUserSearch = useMemo(
    () =>
      canAddAlien && isPopulatedString(alienUserSearchId)
        ? { searchId: alienUserSearchId, params: alienUserSearchParams }
        : undefined,
    [canAddAlien, alienUserSearchId, alienUserSearchParams]
  );

  const hasRowActions = rows.some((row) => row.worklogActions?.length);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const firstShown = total === 0 ? 0 : pageIndex * PAGE_SIZE + 1;
  const lastShown = pageIndex * PAGE_SIZE + rows.length;

  function toggleSort(field: WorklogSortField) {
    setSort((current) =>
      current.sortField === field
        ? {
            sortField: field,
            sortDirection: current.sortDirection === "ASC" ? "DESC" : "ASC",
          }
        : { sortField: field, sortDirection: "ASC" }
    );
  }

  function askDelete(worklog: Worklog_DETAILED) {
    confirm({
      title: "Delete worklog?",
      body: `${formatWorklogMinutes(worklog.minutesSpent)} on ${formatWorklogDate(worklog.loggedAt)} will be removed.`,
      successButtonText: "Delete",
      onSuccess: async () => {
        try {
          await deleteWorklog(worklog.id!);
          // Stay on the page unless it was its last entry.
          load(rows.length === 1 && pageIndex > 0 ? pageIndex - 1 : pageIndex);
        } catch {
          toast.error("Failed to delete the worklog.");
        }
      },
    });
  }

  const sortableHead = (
    field: WorklogSortField,
    label: string,
    end = false
  ) => (
    <SortableHead
      label={label}
      direction={sort.sortField === field ? sort.sortDirection : undefined}
      onClick={() => toggleSort(field)}
      align={end ? "end" : "start"}
    />
  );

  return (
    <section className="border-border bg-background flex flex-col overflow-hidden rounded-[9px] border">
      <header className="bg-brand-soft flex h-11 shrink-0 items-center justify-between gap-3 pr-2 pl-4">
        <h3 className="text-brand-500 truncate text-sm font-medium">{title}</h3>
        {canAdd && (
          <Button
            variant="outline"
            size="sm"
            className="border-brand-soft text-brand-500 h-8 gap-1.5 rounded-lg font-normal"
            onClick={() => setFormState({ open: true })}
          >
            <Plus className="size-4" />
            Log time
          </Button>
        )}
      </header>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-36">
              {sortableHead("loggedAt", "Date")}
            </TableHead>
            <TableHead className="w-56">
              {sortableHead("userName", "User")}
            </TableHead>
            <TableHead className="w-28 text-right">
              {sortableHead("minutesSpent", "Time spent", true)}
            </TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="w-56">
              {sortableHead("authorUserName", "Logged by")}
            </TableHead>
            {hasRowActions && <TableHead className="w-12" />}
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading &&
            rows.length === 0 &&
            Array.from({ length: 3 }).map((_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                <TableCell colSpan={hasRowActions ? 6 : 5}>
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))}

          {!loading && !failed && rows.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={5}
                className="text-muted-foreground py-6 text-center"
              >
                No time logged yet.
              </TableCell>
            </TableRow>
          )}

          {failed && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={hasRowActions ? 6 : 5} className="py-4">
                <div className="flex items-center justify-center gap-3">
                  <p className="text-destructive text-sm">
                    Failed to load the worklog.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => load(pageIndex)}
                  >
                    Retry
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )}

          {!failed &&
            rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(loading && "opacity-60 transition-opacity")}
              >
                <TableCell className="whitespace-nowrap">
                  {formatWorklogDate(row.loggedAt)}
                </TableCell>
                <TableCell>
                  {row.user && (
                    <div className="inline-flex max-w-52">
                      <UserResourceLink data={row.user} withTooltip />
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap tabular-nums">
                  {formatWorklogMinutes(row.minutesSpent)}
                </TableCell>
                <TableCell>
                  <div className="line-clamp-2 max-w-md break-words whitespace-pre-wrap">
                    {row.description}
                  </div>
                </TableCell>
                <TableCell>
                  {row.authorUser && (
                    <div className="inline-flex max-w-52">
                      <UserResourceLink data={row.authorUser} withTooltip />
                    </div>
                  )}
                </TableCell>
                {hasRowActions && (
                  <TableCell className="py-1">
                    <RowActions
                      worklog={row}
                      onEdit={() => setFormState({ open: true, worklog: row })}
                      onDelete={() => askDelete(row)}
                    />
                  </TableCell>
                )}
              </TableRow>
            ))}
        </TableBody>
      </Table>

      {total > PAGE_SIZE && (
        <footer className="border-border text-muted-foreground flex items-center justify-end gap-3 border-t px-4 py-2 text-sm">
          <span className="tabular-nums">
            {firstShown}–{lastShown} of {total}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="iconSm"
              aria-label="Previous page"
              disabled={loading || pageIndex === 0}
              onClick={() => load(pageIndex - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="iconSm"
              aria-label="Next page"
              disabled={loading || pageIndex >= pageCount - 1}
              onClick={() => load(pageIndex + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </footer>
      )}

      <WorklogFormDialog
        open={formState.open}
        onOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
        worklog={formState.worklog}
        twinId={twinId}
        alienUserSearch={alienUserSearch}
        // A new entry lands wherever the sort puts it: start over from the
        // first page; an edited one stays on the page it was on.
        onSaved={() => load(formState.worklog ? pageIndex : 0)}
      />
    </section>
  );
}

function SortableHead({
  label,
  direction,
  onClick,
  align,
}: {
  label: string;
  direction?: "ASC" | "DESC";
  onClick: () => void;
  align: "start" | "end";
}) {
  const Icon = direction === "DESC" ? ArrowDown : ArrowUp;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "hover:text-foreground inline-flex items-center gap-1 transition-colors",
        align === "end" && "flex-row-reverse",
        direction && "text-foreground"
      )}
    >
      {label}
      <Icon className={cn("size-3.5", !direction && "invisible")} />
    </button>
  );
}

function RowActions({
  worklog,
  onEdit,
  onDelete,
}: {
  worklog: Worklog_DETAILED;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const canEdit = worklog.worklogActions?.includes("EDIT") ?? false;
  const canDelete = worklog.worklogActions?.includes("DELETE") ?? false;
  if (!canEdit && !canDelete) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="iconSm"
          aria-label="Worklog actions"
          className="text-muted-foreground"
        >
          <Ellipsis className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canEdit && (
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil className="size-4" />
            Edit
          </DropdownMenuItem>
        )}
        {canDelete && (
          <DropdownMenuItem
            onSelect={onDelete}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
