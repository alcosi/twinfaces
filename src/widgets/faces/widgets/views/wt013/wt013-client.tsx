"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ColumnDef, PaginationState } from "@tanstack/table-core";
import { EllipsisVertical, UserMinus } from "lucide-react";
import { useMemo, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { AutoFormValueInfo, AutoFormValueType } from "@/components/auto-field";
import { ComboboxFormField } from "@/components/form-fields";

import {
  SpaceRoleUserFilters,
  SpaceRoleUserGroup,
  SpaceRoleUserSortField,
  SpaceRoleUser_DETAILED,
  useSpaceRoleConfiguredSelectAdapterFactory,
  useSpaceRoleUserGroupConfigured,
  useSpaceRoleUserSearchConfigured,
  useSpaceRoleUsersManage,
} from "@/entities/space-role";
import { useUserConfiguredSelectAdapterFactory } from "@/entities/user";
import { useActionDialogs } from "@/features/ui/action-dialogs";
import { UserResourceLink } from "@/features/user/ui";
import { PagedResponse, SortV1 } from "@/shared/api";
import {
  FIRST_ID_EXTRACTOR,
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
  DataTableHandle,
  FiltersState,
  SortableHeader,
  buildCountGroupings,
  narrowBy,
} from "../../../../crud-data-table";

type ConfiguredSearch = {
  searchId: string;
  /** The search context, re-sent as the config delivers it (TWINS-990). */
  params?: Record<string, string>;
};

type Props = {
  title: string;
  /** The pointed twin: the space whose roles the members are in. */
  spaceId: string;
  memberSearch: ConfiguredSearch;
  /** Roles a user can be added to; absent — no adding. */
  roleSearch?: ConfiguredSearch;
  /** Users that can be added; absent — no adding. */
  userSearch?: ConfiguredSearch;
  canManage: boolean;
};

const ADD_MEMBER_SCHEMA = z.object({
  roleId: FIRST_ID_EXTRACTOR,
  userIds: z
    .array(z.object({ id: z.string().uuid() }))
    .min(1, "Pick at least one user")
    .transform((users) => users.map((user) => user.id)),
});

type AddMemberInput = z.input<typeof ADD_MEMBER_SCHEMA>;
type AddMemberValues = z.output<typeof ADD_MEMBER_SCHEMA>;

// The search's own default order; a clicked header replaces it.
const DEFAULT_SORT = { sortField: "createdAt", sortDirection: "DESC" } as const;

export function WT013Client({
  title,
  spaceId,
  memberSearch,
  roleSearch,
  userSearch,
  canManage,
}: Props) {
  const tableRef = useRef<DataTableHandle>(null);
  const { searchMembers } = useSpaceRoleUserSearchConfigured();
  const { groupMembers } = useSpaceRoleUserGroupConfigured();
  const { manageMembers } = useSpaceRoleUsersManage();
  const { confirm } = useActionDialogs();
  const roleAdapterFactory = useSpaceRoleConfiguredSelectAdapterFactory();
  const userAdapterFactory = useUserConfiguredSelectAdapterFactory();

  const canAdd = canManage && Boolean(roleSearch && userSearch);

  // Only what the configured searches return may be picked: whom can be put
  // in which role is the backend's call.
  const roleAdapter = useMemo(
    () =>
      roleSearch
        ? roleAdapterFactory(roleSearch.searchId, roleSearch.params)
        : undefined,
    [roleAdapterFactory, roleSearch]
  );
  const userAdapter = useMemo(
    () =>
      userSearch
        ? userAdapterFactory(userSearch.searchId, {
            params: userSearch.params,
            strict: true,
          })
        : undefined,
    [userAdapterFactory, userSearch]
  );

  // The usual filter button and side panel. Role and user are picked from the
  // same configured searches as in "Add"; without them, by name only.
  const filtersInfo = useMemo(() => {
    const info: Record<string, AutoFormValueInfo> = {};
    if (roleAdapter) {
      info.spaceRoleIdList = {
        type: AutoFormValueType.combobox,
        label: "Role",
        selectPlaceholder: "Select roles",
        searchPlaceholder: "Search roles...",
        noItemsText: "No roles found",
        multi: true,
        ...roleAdapter,
      };
    }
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
    }
    info.userNameLikeList = {
      type: AutoFormValueType.tag,
      label: "User name",
      placeholder: "Search by name...",
    };
    return info;
  }, [roleAdapter, userAdapter]);

  const form = useForm<AddMemberInput>({
    resolver: zodResolver(ADD_MEMBER_SCHEMA),
    defaultValues: { roleId: [], userIds: [] } as unknown as AddMemberInput,
  });

  async function fetchMembers(
    pagination: PaginationState,
    filters: FiltersState,
    sort?: SortV1
  ): Promise<PagedResponse<SpaceRoleUser_DETAILED>> {
    try {
      return await searchMembers({
        ...memberSearch,
        narrow: resolveNarrow(spaceId, filters.filters),
        sorts: toSorts(sort),
        pagination,
      });
    } catch {
      toast.error("Failed to load the members");
      return { data: [], pagination: {} };
    }
  }

  // Grouped by role by default; by user too. Groups count on the server over
  // the same configured search, narrowed by the groups opened above.
  const { chartGroupings, grouping } = useMemo(
    () =>
      buildCountGroupings<
        SpaceRoleUser_DETAILED,
        SpaceRoleUserGroup & { count: number },
        SpaceRoleUserFilters
      >({
        fields: [
          {
            key: "role",
            label: "Role",
            groupField: "spaceRoleId",
            getValue: (g) => g.spaceRoleId,
            getText: (g) => g.spaceRole?.name || g.spaceRole?.key,
            narrow: narrowBy.idList<SpaceRoleUserFilters>("spaceRoleIdList"),
          },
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
            narrow: narrowBy.idList<SpaceRoleUserFilters>("userIdList"),
          },
        ],
        resolveFilters: ({ filters }) => resolveNarrow(spaceId, filters),
        count: async ({ filters, groupField, offset, limit }) => {
          const page = await groupMembers({
            ...memberSearch,
            narrow: filters,
            groupField: groupField as "spaceRoleId" | "userId",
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
          searchMembers({
            ...memberSearch,
            narrow: filters,
            sorts: toSorts(sort),
            pagination,
          }),
      }),
    [spaceId, memberSearch, groupMembers, searchMembers]
  );

  function askRemove(member: SpaceRoleUser_DETAILED) {
    if (!member.spaceRoleId || !member.userId) return;
    const name = member.user?.fullName ?? "The user";
    const role = member.spaceRole?.name ?? "the role";

    confirm({
      title: "Remove from role?",
      body: `${name} will no longer be in ${role}.`,
      successButtonText: "Remove",
      onSuccess: async () => {
        try {
          await manageMembers({
            spaceId,
            roleId: member.spaceRoleId!,
            exit: [member.userId!],
          });
          tableRef.current?.refresh();
        } catch {
          toast.error("Failed to remove the user from the role.");
        }
      },
    });
  }

  const columns: ColumnDef<SpaceRoleUser_DETAILED>[] = [
    {
      id: "userId",
      accessorKey: "userId",
      header: () => <SortableHeader title="User" sortField="userName" />,
      cell: ({ row: { original } }) =>
        original.user ? (
          <div className="inline-flex max-w-56">
            <UserResourceLink data={original.user} withTooltip />
          </div>
        ) : (
          original.userId
        ),
    },
    {
      id: "spaceRoleId",
      accessorKey: "spaceRoleId",
      header: () => <SortableHeader title="Role" sortField="spaceRoleName" />,
      cell: ({ row: { original } }) =>
        original.spaceRole?.name ||
        original.spaceRole?.key ||
        original.spaceRoleId,
    },
    {
      id: "createdByUserId",
      accessorKey: "createdByUserId",
      header: "Added by",
      cell: ({ row: { original } }) =>
        original.createdByUser && (
          <div className="inline-flex max-w-56">
            <UserResourceLink data={original.createdByUser} withTooltip />
          </div>
        ),
    },
    ...(canManage
      ? [
          {
            id: "actions",
            header: "",
            cell: ({ row: { original } }) => (
              <div
                className="flex justify-end"
                onClick={(event) => event.stopPropagation()}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="iconS6"
                      aria-label="Member actions"
                    >
                      <EllipsisVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => askRemove(original)}
                      className="text-destructive focus:text-destructive cursor-pointer"
                    >
                      <UserMinus className="mr-2 h-4 w-4" />
                      Remove from role
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ),
          } satisfies ColumnDef<SpaceRoleUser_DETAILED>,
        ]
      : []),
  ];

  // The form's zod resolver already turned the picks into ids.
  async function handleAdd({ roleId, userIds }: AddMemberValues) {
    // A failure propagates: the sheet stays open with what was picked and
    // reports it.
    await manageMembers({ spaceId, roleId, enter: userIds });
    toast.success("Members added");
  }

  return (
    <CrudDataTable
      ref={tableRef}
      // Not an admin route: no route permission gates the table's create.
      permissionSegment="wt013-members"
      title={title}
      columns={columns}
      defaultVisibleColumns={columns}
      getRowId={(row) => row.id!}
      fetcher={fetchMembers}
      filters={{ filtersInfo }}
      chartGroupings={chartGroupings}
      grouping={grouping}
      defaultGroupFieldKeys={["role"]}
      disableRowClick
      dialogForm={canAdd ? form : undefined}
      onCreateSubmit={
        canAdd ? (values) => handleAdd(values as AddMemberValues) : undefined
      }
      modalTitle="Add to role"
      submitButtonLabel="Add"
      renderFormFields={() =>
        roleAdapter &&
        userAdapter && (
          <div className="space-y-6">
            <ComboboxFormField
              control={form.control}
              name="roleId"
              label="Role"
              selectPlaceholder="Select a role"
              searchPlaceholder="Search roles..."
              noItemsText="No roles found"
              required
              {...roleAdapter}
            />
            <ComboboxFormField
              control={form.control}
              name="userIds"
              label="Users"
              selectPlaceholder="Select users"
              searchPlaceholder="Search users..."
              noItemsText="No users found"
              multi
              required
              {...userAdapter}
            />
          </div>
        )
      }
    />
  );
}

// Members of the widget's space only — the one "Add" puts users in; the
// configured search alone spans every space of the domain. The filter panel
// narrows further; groups open through the same narrow.
function resolveNarrow(
  spaceId: string,
  filters: Record<string, unknown> = {}
): SpaceRoleUserFilters {
  const spaceRoleIdList = toArrayOfString(
    toArray(filters.spaceRoleIdList),
    "id"
  );
  const userIdList = toArrayOfString(toArray(filters.userIdList), "id");
  const userNameLikeList = toArrayOfString(
    toArray(filters.userNameLikeList),
    "id"
  ).map(wrapWithPercent);

  return {
    twinIdList: [spaceId],
    ...(spaceRoleIdList.length ? { spaceRoleIdList } : {}),
    ...(userIdList.length ? { userIdList } : {}),
    ...(userNameLikeList.length ? { userNameLikeList } : {}),
  };
}

function toSorts(sort?: SortV1) {
  return sort?.field
    ? [
        {
          sortField: sort.field as SpaceRoleUserSortField,
          sortDirection: sort.direction ?? "ASC",
        },
      ]
    : [DEFAULT_SORT];
}
