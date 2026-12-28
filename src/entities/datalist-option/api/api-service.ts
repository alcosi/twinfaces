import { PaginationState } from "@tanstack/table-core";

import {
  DataListOptionCountGroupField,
  DataListOptionCreateRqDV1,
  DataListOptionFilters,
  DataListOptionSortField,
  DataListOptionUpdateRqV1,
} from "@/entities/datalist-option";
import { ApiSettings, getApiDomainHeaders } from "@/shared/api";

export function createDatalistOptionApi(settings: ApiSettings) {
  function search({
    pagination,
    filters,
    sortField,
    sortDirection,
  }: {
    pagination: PaginationState;
    filters: DataListOptionFilters;
    sortField?: DataListOptionSortField;
    sortDirection?: "ASC" | "DESC";
  }) {
    return settings.client.POST("/private/data_list_option/search/v2", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showDataListOptionMode: "DETAILED",
          showDataListOption2DataListMode: "MANAGED",
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
        },
      },
      body: {
        search: {
          ...filters,
        },
        sortField,
        sortDirection,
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
    filters: DataListOptionFilters;
    groupFields: DataListOptionCountGroupField[];
    offset?: number;
    limit?: number;
    sortAsc?: boolean;
  }) {
    return settings.client.POST("/private/data_list_option/group/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showDataListOptionMode: "DETAILED",
          showDataListOption2DataListMode: "MANAGED",
          offset,
          limit,
          sortAsc,
        },
      },
      body: {
        search: {
          ...filters,
        },
        groupFields,
      },
    });
  }

  function getById({ dataListOptionId }: { dataListOptionId: string }) {
    return settings.client.GET(
      "/private/data_list_option/{dataListOptionId}/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { dataListOptionId },
          query: {
            lazyRelation: false,
            showDataListOptionMode: "DETAILED",
            showDataListOption2DataListMode: "DETAILED",
          },
        },
      }
    );
  }

  function create({ body }: { body: DataListOptionCreateRqDV1 }) {
    return settings.client.POST("/private/data_list_option/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body: body,
    });
  }

  function update({
    dataListOptionId,
    body,
  }: {
    dataListOptionId: string;
    body: DataListOptionUpdateRqV1;
  }) {
    return settings.client.PUT(
      "/private/data_list_option/{dataListOptionId}/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { dataListOptionId },
        },
        body,
      }
    );
  }

  // A backend-configured option search: the search itself decides which
  // options match, `narrow` only cuts its result further.
  function searchConfigured({
    searchId,
    params,
    narrow,
    pagination,
  }: {
    searchId: string;
    /** The search context, passed on as the config delivers it. */
    params?: Record<string, string>;
    narrow?: DataListOptionFilters;
    pagination: PaginationState;
  }) {
    return settings.client.POST(
      "/private/data_list_option/search/{searchId}/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { searchId },
          query: {
            lazyRelation: false,
            showDataListOptionMode: "DETAILED",
            offset: pagination.pageIndex * pagination.pageSize,
            limit: pagination.pageSize,
          },
        },
        body: { params, narrow },
      }
    );
  }

  return { search, searchConfigured, count, getById, create, update };
}

export type DatalistOptionApi = ReturnType<typeof createDatalistOptionApi>;
