import { PaginationState } from "@tanstack/table-core";

import {
  PermissionGrantSpaceRoleFilters,
  SpaceRoleCountGroupField,
  SpaceRoleCreateRq,
  SpaceRoleFilters,
  SpaceRoleSortField,
  SpaceRoleUpdateRq,
  SpaceRoleUserFilters,
  SpaceRoleUserGroupField,
  SpaceRoleUserSort,
} from "@/entities/space-role";
import { ApiSettings, getApiDomainHeaders } from "@/shared/api";

// The members' users (and who added them) in relatedObjects.userMap. Not in
// the generated schema yet, so kept out of its query type.
const SPACE_ROLE_USER_USER_MODE = { showSpaceRoleUser2UserMode: "DETAILED" };

export function createPermissionSpaceRoleApi(settings: ApiSettings) {
  async function search({
    pagination,
    filters,
    sortField,
    sortDirection,
  }: {
    pagination: PaginationState;
    filters: SpaceRoleFilters;
    sortField?: SpaceRoleSortField;
    sortDirection?: "ASC" | "DESC";
  }) {
    return settings.client.POST(`/private/space_role/search/v1`, {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showSpaceRoleMode: "DETAILED",
          showSpaceRole2TwinClassMode: "DETAILED",
          showTwinClassMode: "DETAILED",
          showSpaceRole2BusinessAccountMode: "DETAILED",
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
          sortAsc: false,
        },
      },
      body: {
        search: { ...filters },
        sortField,
        sortDirection,
      },
    });
  }

  async function count({
    filters,
    groupFields,
    offset,
    limit,
    sortAsc,
  }: {
    filters: SpaceRoleFilters;
    groupFields: SpaceRoleCountGroupField[];
    offset?: number;
    limit?: number;
    sortAsc?: boolean;
  }) {
    return settings.client.POST(`/private/space_role/group/v1`, {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showSpaceRoleMode: "DETAILED",
          showSpaceRole2TwinClassMode: "DETAILED",
          showSpaceRole2BusinessAccountMode: "DETAILED",
          showTwinClassMode: "DETAILED",
          offset,
          limit,
          sortAsc,
        },
      },
      body: {
        search: { ...filters },
        groupFields,
      },
    });
  }

  async function searchPermissionGranSpaceRole({
    pagination,
    filters,
  }: {
    pagination: PaginationState;
    filters: PermissionGrantSpaceRoleFilters;
  }) {
    return settings.client.POST(
      "/private/permission_grant/space_role/search/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          query: {
            lazyRelation: false,
            showPermissionGrantSpaceRoleMode: "DETAILED",
            showPermissionGrantUserGroup2PermissionSchemaMode: "DETAILED",
            showPermissionGrantSpaceRole2SpaceRoleMode: "DETAILED",
            showPermissionGrantSpaceRole2PermissionSchemaMode: "DETAILED",
            showPermissionGrantSpaceRole2UserMode: "DETAILED",
            showSpaceRole2TwinClassMode: "DETAILED",
            PermissionGrantSpaceRole2SpaceRoleMode: "DETAILED",
            SpaceRole2TwinClassMode: "DETAILED",
            offset: pagination.pageIndex * pagination.pageSize,
            limit: pagination.pageSize,
            sortAsc: false,
          },
        },
        body: {
          ...filters,
        },
      }
    );
  }

  async function create({ body }: { body: SpaceRoleCreateRq }) {
    return settings.client.POST("/private/space_role/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body,
    });
  }

  function update({ body }: { body: SpaceRoleUpdateRq }) {
    return settings.client.PUT("/private/space_role/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body,
    });
  }

  // === Members (users in the space roles of a twin), configured searches ===
  // `params` is always the search context exactly as the face config gives it.

  function searchUsersConfigured({
    searchId,
    params,
    narrow,
    sorts,
    pagination,
  }: {
    searchId: string;
    params?: Record<string, string>;
    narrow?: SpaceRoleUserFilters;
    sorts?: SpaceRoleUserSort[];
    pagination: PaginationState;
  }) {
    return settings.client.POST(
      "/private/space_role_user/search/{searchId}/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { searchId },
          query: {
            lazyRelation: false,
            showSpaceRoleUserMode: "DETAILED",
            showSpaceRoleUser2SpaceRoleMode: "DETAILED",
            ...SPACE_ROLE_USER_USER_MODE,
            offset: pagination.pageIndex * pagination.pageSize,
            limit: pagination.pageSize,
          },
        },
        body: { params, narrow, sorts },
      }
    );
  }

  function groupUsersConfigured({
    searchId,
    params,
    narrow,
    groupField,
    offset,
    limit,
  }: {
    searchId: string;
    params?: Record<string, string>;
    narrow?: SpaceRoleUserFilters;
    groupField: SpaceRoleUserGroupField;
    offset?: number;
    limit?: number;
  }) {
    return settings.client.POST(
      "/private/space_role_user/group/{searchId}/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { searchId },
          query: {
            lazyRelation: false,
            showSpaceRoleUserMode: "DETAILED",
            showSpaceRoleUser2SpaceRoleMode: "DETAILED",
            ...SPACE_ROLE_USER_USER_MODE,
            offset,
            limit,
          },
        },
        body: {
          params,
          narrow,
          groupFields: [groupField],
          sort: "COUNT",
          sortDirection: "DESC",
        },
      }
    );
  }

  /** Roles a user can be added to, by a configured role search. */
  function searchConfigured({
    searchId,
    params,
    narrow,
    pagination,
  }: {
    searchId: string;
    params?: Record<string, string>;
    narrow?: SpaceRoleFilters;
    pagination: PaginationState;
  }) {
    return settings.client.POST("/private/space_role/search/{searchId}/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        path: { searchId },
        query: {
          lazyRelation: false,
          showSpaceRoleMode: "DETAILED",
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
        },
      },
      body: { params, narrow },
    });
  }

  /** Adds users to (`enter`) and removes them from (`exit`) a twin's role. */
  function manageUsers({
    spaceId,
    roleId,
    enter,
    exit,
  }: {
    spaceId: string;
    roleId: string;
    enter?: string[];
    exit?: string[];
  }) {
    return settings.client.POST(
      "/private/space/{spaceId}/role/{roleId}/users/manage/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { spaceId, roleId },
        },
        body: { spaceRoleUserEnterList: enter, spaceRoleUserExitList: exit },
      }
    );
  }

  return {
    update,
    create,
    search,
    count,
    searchPermissionGranSpaceRole,
    searchUsersConfigured,
    groupUsersConfigured,
    searchConfigured,
    manageUsers,
  };
}

export type PermissionSpaceRoleApi = ReturnType<
  typeof createPermissionSpaceRoleApi
>;
