import { PaginationState } from "@tanstack/react-table";

import { ApiSettings, getApiDomainHeaders } from "@/shared/api";
import { components } from "@/shared/api/generated/schema";

import {
  DomainUserFilters,
  DomainUserViewQuery,
  PermissionGrantUserFilters,
  QueryUserPermissionGroupViewV1,
  QueryUserPermissionViewV1,
  User,
} from "./types";

export function createUserApi(settings: ApiSettings) {
  async function searchDomainUsers({
    pagination,
    filters,
    header,
  }: {
    pagination: PaginationState;
    filters: DomainUserFilters;
    header?: ReturnType<typeof getApiDomainHeaders>;
  }) {
    return settings.client.POST("/private/domain/user/search/v1", {
      params: {
        header: header ?? getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showDomainUser2UserMode: "DETAILED",
          showDomainUserMode: "DETAILED",
          // Without this the backend skips user group mapping entirely
          // (no userGroupIds / userGroupMap in the response).
          showUser2UserGroupMode: "DETAILED",
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
          sortAsc: false,
        },
      },
      body: {
        ...filters,
      },
    });
  }

  async function searchPermissionGrants({
    pagination,
    filters,
  }: {
    pagination: PaginationState;
    filters: PermissionGrantUserFilters;
  }) {
    return settings.client.POST("/private/permission_grant/user/search/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showPermissionGrantUser2PermissionSchemaMode: "DETAILED",
          showPermissionGrantUser2PermissionMode: "DETAILED",
          showPermissionGrantUser2UserGroupMode: "DETAILED",
          showPermissionGrantUser2UserMode: "DETAILED",
          showPermissionGrantUserMode: "DETAILED",
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
          sortAsc: false,
        },
      },
      body: {
        ...filters,
      },
    });
  }

  /*
   * @deprecated Use `getByAuthToken` instead of this unused function
   */
  function getById({
    id,
    query = {},
  }: {
    id: string;
    query?: DomainUserViewQuery;
  }) {
    return settings.client.GET(`/private/domain/user/{userId}/v1`, {
      params: {
        header: getApiDomainHeaders(settings),
        path: { userId: id },
        query: query,
      },
    });
  }

  function getByAuthToken({ query = {} }: { query?: DomainUserViewQuery }) {
    return settings.client.GET("/private/domain/user/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        query: query,
      },
    });
  }

  function update({ id, body }: { id: string; body: User }) {
    return settings.client.PUT(`/private/user/{userId}/v1`, {
      params: {
        header: getApiDomainHeaders(settings),
        path: { userId: id },
      },
      body: body,
    });
  }

  function getPermissionsByUserId({
    userId,
    query = {},
  }: {
    userId: string;
    query?: QueryUserPermissionViewV1;
  }) {
    return settings.client.GET("/private/user/{userId}/permission/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        path: { userId },
        query: query,
      },
    });
  }

  function getPermissionGroupsByUserId({
    userId,
    query = {},
  }: {
    userId: string;
    query?: QueryUserPermissionGroupViewV1;
  }) {
    return settings.client.GET("/private/user/{userId}/permission_group/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        path: { userId },
        query: query,
      },
    });
  }

  // A backend-configured user search: the search itself decides which users
  // match, `narrow` only cuts its result further.
  function searchConfigured({
    searchId,
    params,
    narrow,
    pagination,
  }: {
    searchId: string;
    /** The search context, passed on as the config delivers it. */
    params?: Record<string, string>;
    narrow?: components["schemas"]["UserSearchV1"];
    pagination: PaginationState;
  }) {
    return settings.client.POST("/private/user/search/{searchId}/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        path: { searchId },
        query: {
          // Without it the users are counted (total) but not returned.
          showUserMode: "DETAILED",
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
        },
      },
      body: { params, narrow },
    });
  }

  return {
    searchConfigured,
    searchDomainUsers,
    searchPermissionGrants,
    getById,
    update,
    getPermissionsByUserId,
    getPermissionGroupsByUserId,
    getByAuthToken,
  };
}

export type UserApi = ReturnType<typeof createUserApi>;
