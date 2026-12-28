import { PaginationState } from "@tanstack/react-table";

import { ApiSettings, SortV1, getApiDomainHeaders } from "@/shared/api";

import {
  TwinStatusCountGroupField,
  TwinStatusCreateRq,
  TwinStatusDuplicateRq,
  TwinStatusExportSqlRq,
  TwinStatusFilters,
  TwinStatusSortField,
  TwinStatusUpdateRq,
} from "./types";

export function createTwinStatusApi(settings: ApiSettings) {
  function create({ body }: { body: TwinStatusCreateRq }) {
    return settings.client.POST("/private/twin_status/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body,
    });
  }

  function update({ body }: { body: TwinStatusUpdateRq }) {
    return settings.client.PUT("/private/twin_status/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body,
    });
  }

  function getById({ twinStatusId }: { twinStatusId: string }) {
    return settings.client.GET(`/private/twin_status/{twinStatusId}/v1`, {
      params: {
        header: getApiDomainHeaders(settings),
        path: { twinStatusId },
        query: {
          lazyRelation: false,
          showStatusMode: "DETAILED",
          showTwinStatus2TwinClassMode: "DETAILED",
        },
      },
    });
  }

  function search({
    pagination,
    filters,
    sort,
  }: {
    pagination: PaginationState;
    filters?: TwinStatusFilters;
    sort?: SortV1;
  }) {
    return settings.client.POST("/private/twin_status/search/v2", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showStatusMode: "DETAILED",
          showTwinStatus2TwinClassMode: "DETAILED",
          showTwinClassMode: "DETAILED",
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
        },
      },
      body: {
        search: { ...filters },
        sortField: sort?.field as TwinStatusSortField | undefined,
        sortDirection: sort?.direction,
      },
    });
  }

  function count({
    filters,
    groupFields,
    offset,
    limit,
    sortAsc,
  }: {
    filters?: TwinStatusFilters;
    groupFields: TwinStatusCountGroupField[];
    offset?: number;
    limit?: number;
    sortAsc?: boolean;
  }) {
    return settings.client.POST("/private/twin_status/group/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showStatusMode: "DETAILED",
          showTwinStatus2TwinClassMode: "DETAILED",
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

  function duplicate({ body }: { body: TwinStatusDuplicateRq }) {
    return settings.client.POST("/private/twin_status/duplicate/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body: body,
    });
  }

  function exportSql({ body }: { body: TwinStatusExportSqlRq }) {
    return settings.client.POST("/private/twin_status/export/sql/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body: body,
      parseAs: "text",
    });
  }

  // A backend-configured status search: the search itself decides which
  // statuses match, `narrow` only cuts its result further.
  function searchConfigured({
    searchId,
    params,
    narrow,
    pagination,
  }: {
    searchId: string;
    /** The search context, passed on as the config delivers it. */
    params?: Record<string, string>;
    narrow?: TwinStatusFilters;
    pagination: PaginationState;
  }) {
    return settings.client.POST("/private/twin_status/search/{searchId}/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        path: { searchId },
        query: {
          lazyRelation: false,
          showStatusMode: "DETAILED",
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
        },
      },
      body: { params, narrow },
    });
  }

  return {
    create,
    update,
    getById,
    search,
    searchConfigured,
    count,
    duplicate,
    exportSql,
  };
}

export type TwinStatusApi = ReturnType<typeof createTwinStatusApi>;
