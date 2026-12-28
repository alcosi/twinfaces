"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ColumnDef, PaginationState } from "@tanstack/table-core";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import { useMemo, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AutoFormValueInfo, AutoFormValueType } from "@/components/auto-field";

import { useUserConfiguredSelectAdapterFactory } from "@/entities/user";
import {
  WorklogFilters,
  WorklogGroup,
  WorklogSort,
  WorklogSortField,
  Worklog_DETAILED,
  formatWorklogDate,
  formatWorklogMinutes,
  parseWorklogDuration,
  useWorklogGroupConfigured,
  useWorklogMutations,
  useWorklogSearchConfigured,
} from "@/entities/worklog";
import { useActionDialogs } from "@/features/ui/action-dialogs";
import { UserResourceLink } from "@/features/user/ui";
import { PagedResponse, SortV1 } from "@/shared/api";
import {
  isPopulatedString,
  toArray,
  toArrayOfString,
  wrapWithPercent,
} from "@/shared/libs";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";

import {
  CrudDataTable,
  CrudDataTableDialog,
  CrudDataTableDialogRef,
  DataTableHandle,
  FiltersState,
  SortableHeader,
  buildCountGroupings,
  narrowBy,
} from "../../../../crud-data-table";
import {
  WORKLOG_FORM_SCHEMA,
  WorklogFormFields,
  WorklogFormInput,
  WorklogFormValues,
  toWorklogFormValues,
} from "./worklog-form";

// The configured search's own default order; a clicked header replaces it.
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

/**
 * The worklog as the usual table: header with filters, grouping and columns,
 * "+" opening the log time sheet, edit and delete in each row's menu.
 */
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
  const tableRef = useRef<DataTableHandle>(null);
  const editDialogRef = useRef<CrudDataTableDialogRef>(null);
  // The entry being edited: its user decides whether the user is re-sent.
  const editedRef = useRef<Worklog_DETAILED | undefined>(undefined);

  const { searchWorklogsConfigured } = useWorklogSearchConfigured();
  const { groupWorklogs } = useWorklogGroupConfigured();
  const { createWorklog, updateWorklog, deleteWorklog } = useWorklogMutations();
  const { confirm } = useActionDialogs();
  const userAdapterFactory = useUserConfiguredSelectAdapterFactory();

  // The search context goes to the backend exactly as the config delivered it.
  const worklogSearch = useMemo(
    () => ({ searchId: worklogSearchId, params: worklogSearchParams }),
    [worklogSearchId, worklogSearchParams]
  );

  // The configured user search: who time can be logged for, and whom the
  // user filters offer. Only what it returns may be picked.
  const userAdapter = useMemo(
    () =>
      isPopulatedString(alienUserSearchId)
        ? userAdapterFactory(alienUserSearchId, {
            params: alienUserSearchParams,
            strict: true,
          })
        : undefined,
    [userAdapterFactory, alienUserSearchId, alienUserSearchParams]
  );
  // Logging for someone else also needs WORKLOG_ADD_ALIEN.
  const logForAdapter = canAddAlien ? userAdapter : undefined;

  const filtersInfo = useMemo(() => {
    const info: Record<string, AutoFormValueInfo> = {
      loggedAt: { type: AutoFormValueType.dateRange, label: "Date" },
    };
    if (userAdapter) {
      info.userIdList = {
        type: AutoFormValueType.combobox,
        label: "User",
        selectPlaceholder: "Select users",
        searchPlaceholder: "Search users...",
        noItemsText: "No users found",
        multi: true,
        ...userAdapter,
      };
      info.authorUserIdList = {
        type: AutoFormValueType.combobox,
        label: "Logged by",
        selectPlaceholder: "Select users",
        searchPlaceholder: "Search users...",
        noItemsText: "No users found",
        multi: true,
        ...userAdapter,
      };
    }
    info.descriptionLikeList = {
      type: AutoFormValueType.tag,
      label: "Description",
      placeholder: "Search by description...",
    };
    return info;
  }, [userAdapter]);

  const createForm = useForm<WorklogFormInput, unknown, WorklogFormValues>({
    resolver: zodResolver(WORKLOG_FORM_SCHEMA),
    defaultValues: toWorklogFormValues(),
  });
  const editForm = useForm<WorklogFormInput, unknown, WorklogFormValues>({
    resolver: zodResolver(WORKLOG_FORM_SCHEMA),
    defaultValues: toWorklogFormValues(),
  });

  // The form's resolver has already turned the picks into ids. A failure
  // propagates: the sheet stays open and reports it.
  async function handleCreate(values: WorklogFormValues) {
    const description = values.description?.trim();
    await createWorklog({
      twinId,
      minutesSpent: parseWorklogDuration(values.duration)!,
      loggedAt: values.loggedAt,
      description: description || undefined,
      // Sent only when filled; otherwise the time is the current user's.
      userId: logForAdapter ? values.userId : undefined,
    });
    toast.success("Time logged");
  }

  async function handleUpdate(id: string, values: WorklogFormValues) {
    const original = editedRef.current;
    await updateWorklog({
      id,
      minutesSpent: parseWorklogDuration(values.duration)!,
      loggedAt: values.loggedAt,
      description: values.description?.trim() ?? "",
      // Reassigning needs extra rights: sent only when actually changed.
      userId:
        logForAdapter && values.userId && values.userId !== original?.userId
          ? values.userId
          : undefined,
    });
    toast.success("Worklog updated");
  }

  function openEdit(worklog: Worklog_DETAILED) {
    editedRef.current = worklog;
    editDialogRef.current?.open({
      id: worklog.id,
      ...toWorklogFormValues(worklog),
    });
  }

  function askDelete(worklog: Worklog_DETAILED) {
    confirm({
      title: "Delete worklog?",
      body: `${formatWorklogMinutes(worklog.minutesSpent)} on ${formatWorklogDate(worklog.loggedAt)} will be removed.`,
      successButtonText: "Delete",
      onSuccess: async () => {
        try {
          await deleteWorklog(worklog.id!);
          tableRef.current?.refresh();
        } catch {
          toast.error("Failed to delete the worklog.");
        }
      },
    });
  }

  async function fetchWorklogs(
    pagination: PaginationState,
    filters: FiltersState,
    sort?: SortV1
  ): Promise<PagedResponse<Worklog_DETAILED>> {
    try {
      return await searchWorklogsConfigured({
        ...worklogSearch,
        narrow: resolveNarrow(filters.filters),
        sorts: toSorts(sort),
        pagination,
      });
    } catch {
      toast.error("Failed to load the worklog");
      return { data: [], pagination: {} };
    }
  }

  // Groups count on the server over the same configured search, narrowed by
  // the filters and the groups opened above.
  const { chartGroupings, grouping } = useMemo(
    () =>
      buildCountGroupings<
        Worklog_DETAILED,
        WorklogGroup & { count: number },
        WorklogFilters
      >({
        fields: [
          {
            key: "user",
            label: "User",
            groupField: "userId",
            getValue: (g) => g.userId,
            renderLabel: (g) =>
              g.user ? (
                <UserResourceLink data={g.user} withTooltip />
              ) : (
                g.userId
              ),
            narrow: narrowBy.idList<WorklogFilters>("userIdList"),
          },
          {
            key: "author",
            label: "Logged by",
            groupField: "authorUserId",
            getValue: (g) => g.authorUserId,
            renderLabel: (g) =>
              g.authorUser ? (
                <UserResourceLink data={g.authorUser} withTooltip />
              ) : (
                g.authorUserId
              ),
            narrow: narrowBy.idList<WorklogFilters>("authorUserIdList"),
          },
        ],
        resolveFilters: ({ filters }) => resolveNarrow(filters),
        count: async ({ filters, groupField, offset, limit }) => {
          const page = await groupWorklogs({
            ...worklogSearch,
            narrow: filters,
            groupField: groupField as "userId" | "authorUserId",
            offset,
            limit,
          });
          return {
            items: page.items.map((group) => ({
              ...group,
              count: group.count ?? 0,
            })),
            total: page.total,
          };
        },
        fetchRows: ({ filters, pagination, sort }) =>
          searchWorklogsConfigured({
            ...worklogSearch,
            narrow: filters,
            sorts: toSorts(sort),
            pagination,
          }),
      }),
    [worklogSearch, groupWorklogs, searchWorklogsConfigured]
  );

  const columns: ColumnDef<Worklog_DETAILED>[] = [
    {
      id: "loggedAt",
      accessorKey: "loggedAt",
      header: () => <SortableHeader title="Date" sortField="loggedAt" />,
      cell: ({ row: { original } }) => (
        <span className="whitespace-nowrap">
          {formatWorklogDate(original.loggedAt)}
        </span>
      ),
    },
    {
      id: "userId",
      accessorKey: "userId",
      header: () => <SortableHeader title="User" sortField="userName" />,
      cell: ({ row: { original } }) =>
        original.user && (
          <div className="inline-flex max-w-56">
            <UserResourceLink data={original.user} withTooltip />
          </div>
        ),
    },
    {
      id: "minutesSpent",
      accessorKey: "minutesSpent",
      header: () => (
        <SortableHeader title="Time spent" sortField="minutesSpent" />
      ),
      meta: { align: "right" },
      cell: ({ row: { original } }) => (
        <span className="whitespace-nowrap tabular-nums">
          {formatWorklogMinutes(original.minutesSpent)}
        </span>
      ),
    },
    {
      id: "description",
      accessorKey: "description",
      header: "Description",
      cell: ({ row: { original } }) =>
        original.description && (
          <div className="line-clamp-2 max-w-md break-words whitespace-pre-wrap">
            {original.description}
          </div>
        ),
    },
    {
      id: "authorUserId",
      accessorKey: "authorUserId",
      header: () => (
        <SortableHeader title="Logged by" sortField="authorUserName" />
      ),
      cell: ({ row: { original } }) =>
        original.authorUser && (
          <div className="inline-flex max-w-56">
            <UserResourceLink data={original.authorUser} withTooltip />
          </div>
        ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row: { original } }) => (
        <RowActions
          worklog={original}
          onEdit={() => openEdit(original)}
          onDelete={() => askDelete(original)}
        />
      ),
    },
  ];

  return (
    <>
      <CrudDataTable
        ref={tableRef}
        // Not an admin route: no route permission gates the table; logging is
        // gated by the twin's WORKLOG_ADD, each row by its own actions.
        permissionSegment="wt012-worklog"
        title={title}
        columns={columns}
        defaultVisibleColumns={columns}
        getRowId={(row) => row.id!}
        fetcher={fetchWorklogs}
        filters={{ filtersInfo }}
        chartGroupings={chartGroupings}
        grouping={grouping}
        disableRowClick
        dialogForm={canAdd ? createForm : undefined}
        onCreateSubmit={
          canAdd
            ? (values) => handleCreate(values as WorklogFormValues)
            : undefined
        }
        modalTitle="Log time"
        submitButtonLabel="Log time"
        renderFormFields={() => (
          <WorklogFormFields form={createForm} userAdapter={logForAdapter} />
        )}
      />

      <CrudDataTableDialog
        ref={editDialogRef}
        dialogForm={editForm}
        renderFormFields={() => (
          <WorklogFormFields form={editForm} userAdapter={logForAdapter} />
        )}
        onUpdateSubmit={(id, values) =>
          handleUpdate(id, values as WorklogFormValues)
        }
        onSubmitSuccess={() => tableRef.current?.refresh()}
        title="Edit worklog"
        submitButtonLabel="Save"
      />
    </>
  );
}

// The filter panel narrows the configured search; groups open through the
// same narrow.
function resolveNarrow(filters: Record<string, unknown> = {}): WorklogFilters {
  const loggedAt = filters.loggedAt as { from?: string; to?: string };
  const userIdList = toArrayOfString(toArray(filters.userIdList), "id");
  const authorUserIdList = toArrayOfString(
    toArray(filters.authorUserIdList),
    "id"
  );
  const descriptionLikeList = toArrayOfString(
    toArray(filters.descriptionLikeList),
    "id"
  ).map(wrapWithPercent);

  return {
    ...(loggedAt?.from || loggedAt?.to
      ? {
          loggedAt: {
            ...(loggedAt.from ? { from: loggedAt.from } : {}),
            ...(loggedAt.to ? { to: loggedAt.to } : {}),
          },
        }
      : {}),
    ...(userIdList.length ? { userIdList } : {}),
    ...(authorUserIdList.length ? { authorUserIdList } : {}),
    ...(descriptionLikeList.length ? { descriptionLikeList } : {}),
  };
}

function toSorts(sort?: SortV1): WorklogSort[] {
  return sort?.field
    ? [
        {
          sortField: sort.field as WorklogSortField,
          sortDirection: sort.direction ?? "ASC",
        },
      ]
    : [DEFAULT_SORT];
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
          onClick={(event) => event.stopPropagation()}
        >
          <EllipsisVertical className="size-4" />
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
