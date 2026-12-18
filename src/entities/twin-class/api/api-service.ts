import { PaginationState } from "@tanstack/table-core";

import { TwinSimpleFilters } from "@/entities/twin/server";
import { ApiSettings, getApiDomainHeaders } from "@/shared/api";
import { operations } from "@/shared/api/generated/schema";

import {
  RuleFilters,
  TagSearchFilters,
  TwinClassCountGroupField,
  TwinClassCreateRq,
  TwinClassDuplicateRq,
  TwinClassDynamicMarkerCreateRq,
  TwinClassDynamicMarkerFilters,
  TwinClassDynamicMarkerUpdateRq,
  TwinClassExportSql,
  TwinClassFilters,
  TwinClassSortField,
  TwinClassUpdateRq,
  TwinClassValidHeadFilters,
  TwinClassValidHeadQuery,
} from "./types";

export function createTwinClassApi(settings: ApiSettings) {
  function search({
    pagination,
    search,
    filters,
    sortField,
    sortDirection,
  }: {
    pagination: PaginationState;
    search?: string;
    filters: TwinClassFilters;
    sortField?: TwinClassSortField;
    sortDirection?: "ASC" | "DESC";
  }) {
    return settings.client.POST("/private/twin_class/search/v2", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showTwinClassMode: "MANAGED",
          showTwinClassHead2TwinClassMode: "DETAILED",
          showTwinClassExtends2TwinClassMode: "DETAILED",
          showTwinClassMarker2DataListOptionMode: "DETAILED",
          showTwinClassTag2DataListOptionMode: "DETAILED",
          showTwinClass2TwinClassFieldMode: "DETAILED",
          // Without it the API returns neither `fieldIds` nor the fields
          // themselves, and the twin create form has no class fields to render.
          showTwinClassFieldCollectionMode: "SHOW",
          showTwinClass2PermissionMode: "DETAILED",
          showTwinClassSegmentMode: "SHOW",
          showTwinClassFreezeMode: "DETAILED",
          showTwinClassFreeze2StatusMode: "DETAILED",
          showTwinClassMode2TwinClassFreezeMode: "DETAILED",
          showTwinClassMarker2DataListMode: "DETAILED",
          showTwinClassTag2DataListMode: "DETAILED",
          showTwinClassFlavor2DataListMode: "DETAILED",
          limit: pagination.pageSize,
          offset: pagination.pageIndex * pagination.pageSize,
        },
      },
      body: {
        search: {
          ...filters,
          nameI18nLikeList: search
            ? ["%" + search + "%"]
            : filters.nameI18nLikeList,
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
    filters: TwinClassFilters;
    groupFields: TwinClassCountGroupField[];
    offset?: number;
    limit?: number;
    sortAsc?: boolean;
  }) {
    return settings.client.POST("/private/twin_class/group/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showTwinClassMode: "DETAILED",
          showTwinClassHead2TwinClassMode: "DETAILED",
          showTwinClassExtends2TwinClassMode: "DETAILED",
          showTwinClassMarker2DataListOptionMode: "DETAILED",
          showTwinClassTag2DataListOptionMode: "DETAILED",
          showTwinClass2PermissionMode: "DETAILED",
          showTwinClass2FeaturerMode: "DETAILED",
          showTwinClassFreezeMode: "DETAILED",
          showTwinClassMarker2DataListMode: "DETAILED",
          showTwinClassTag2DataListMode: "DETAILED",
          showTwinClassFlavor2DataListMode: "DETAILED",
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

  function simplifiedSearch({
    pagination,
    filters,
  }: {
    pagination: PaginationState;
    search?: string;
    filters: TwinClassFilters;
  }) {
    return settings.client.POST("/private/twin_class/search/v2", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showTwinClassMode: "MANAGED",
          showTwinClassHead2TwinClassMode: "DETAILED",
          showTwinClass2TwinClassFieldMode: "DETAILED",
          showTwinClassFieldCollectionMode: "SHOW",
          showTwinClass2StatusMode: "DETAILED",
          limit: pagination.pageSize,
          offset: pagination.pageIndex * pagination.pageSize,
        },
      },
      body: {
        search: {
          ...filters,
        },
      },
    });
  }

  function searchBySearchId({
    searchId,
    narrow,
    params = {},
    pagination,
  }: {
    searchId: string;
    narrow: TwinClassFilters;
    params?: Record<string, string>;
    /** Omitted: the backend's default page. */
    pagination?: { pageIndex: number; pageSize: number };
  }) {
    return settings.client.POST("/private/twin_class/search/{searchId}/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          ...(pagination && {
            offset: pagination.pageIndex * pagination.pageSize,
            limit: pagination.pageSize,
          }),
          lazyRelation: false,
          showTwinClassMode: "DETAILED",
          showTwinClassHead2TwinClassMode: "DETAILED",
          showTwinClassExtends2TwinClassMode: "DETAILED",
          showTwinClass2TwinClassFieldMode: "DETAILED",
          showTwinClassFieldCollectionMode: "SHOW",
        },
        path: { searchId },
      },
      body: {
        narrow,
        params,
      },
    });
  }

  function getByKey({
    key,
    query = {},
  }: {
    key: string;
    query: operations["twinClassViewByKeyV1"]["parameters"]["query"];
  }) {
    return settings.client.GET(`/private/twin_class_by_key/{twinClassKey}/v1`, {
      params: {
        header: getApiDomainHeaders(settings),
        path: { twinClassKey: key },
        query: query,
      },
    });
  }

  function getById({
    id,
    query = {},
  }: {
    id: string;
    query: operations["twinClassViewV1"]["parameters"]["query"];
  }) {
    return settings.client.GET(`/private/twin_class/{twinClassId}/v1`, {
      params: {
        header: getApiDomainHeaders(settings),
        path: { twinClassId: id },
        query: query,
      },
    });
  }

  function create({ body }: { body: TwinClassCreateRq }) {
    return settings.client.POST("/private/twin_class/v2", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body: body,
    });
  }

  function update({
    twinClassId,
    body,
  }: {
    twinClassId: string;
    body: TwinClassUpdateRq;
  }) {
    return settings.client.PUT("/private/twin_class/{twinClassId}/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        path: { twinClassId },
      },
      body: body,
    });
  }

  function getValidHeads({
    twinClassId,
    query = {},
    filters,
  }: {
    twinClassId: string;
    query?: TwinClassValidHeadQuery;
    filters?: TwinClassValidHeadFilters;
  }) {
    return settings.client.POST(
      `/private/twin_class/{twinClassId}/valid_heads/v1`,
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { twinClassId },
          query: query,
        },
        body: { ...filters },
      }
    );
  }

  const getLinks = async ({ twinClassId }: { twinClassId: string }) => {
    return settings.client.GET("/private/twin_class/{twinClassId}/link/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        path: { twinClassId },
        query: {
          lazyRelation: false,
          showTwinClass2LinkMode: "DETAILED",
          showLinkDst2TwinClassMode: "DETAILED",
          showLinkMode: "DETAILED",
        },
      },
    });
  };

  function getValidTwinsForLink({
    twinClassId,
    linkId,
    pagination,
    filters,
  }: {
    twinClassId: string;
    linkId: string;
    pagination: PaginationState;
    filters?: TwinSimpleFilters;
  }) {
    return settings.client.POST(
      "/private/twin_class/{twinClassId}/link/{linkId}/valid_twins/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { twinClassId, linkId },
          query: {
            showTwinMode: "DETAILED",
            showTwinClassMode: "DETAILED",
            offset: pagination.pageIndex * pagination.pageSize,
            limit: pagination.pageSize,
          },
        },
        body: filters ?? {},
      }
    );
  }

  function searchTags({
    twinClassId,
    pagination,
    filters,
  }: {
    twinClassId: string;
    pagination: PaginationState;
    filters: TagSearchFilters;
  }) {
    return settings.client.POST(
      "/private/twin_class/{twinClassId}/tag/search/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          path: { twinClassId },
          query: {
            lazyRelation: false,
            //showDataListMode: "DETAILED",
            showDataListOptionMode: "DETAILED",
            offset: pagination.pageIndex * pagination.pageSize,
            limit: pagination.pageSize,
            sortAsc: false,
          },
        },
        body: { ...filters },
      }
    );
  }

  function searchDynamicMarkers({
    pagination,
    filters,
  }: {
    pagination: PaginationState;
    filters: TwinClassDynamicMarkerFilters;
  }) {
    return settings.client.POST(
      "/private/twin_class_dynamic_marker/search/v1",
      {
        params: {
          header: getApiDomainHeaders(settings),
          query: {
            lazyRelation: false,
            showTwinClassDynamicMarkerMode: "DETAILED",
            showTwinClassMode: "DETAILED",
            showTwinMarker2DataListOptionMode: "DETAILED",
            showTwinClassDynamicMarker2TwinClassMode: "DETAILED",
            showTwinClassMarker2DataListOptionMode: "DETAILED",
            showTwinClassDynamicMarker2DataListOptionMode: "DETAILED",
            showTwinClassDynamicMarker2TwinValidatorSetMode: "DETAILED",
            limit: pagination.pageSize,
            offset: pagination.pageIndex * pagination.pageSize,
          },
        },
        body: {
          search: {
            ...filters,
          },
        },
      }
    );
  }

  function updateDynamicMarkers({
    body,
  }: {
    body: TwinClassDynamicMarkerUpdateRq;
  }) {
    return settings.client.PUT("/private/twin_class_dynamic_marker/v1", {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showTwinClassDynamicMarkerMode: "DETAILED",
          showTwinClassMode: "DETAILED",
          showTwinMarker2DataListOptionMode: "DETAILED",
          showTwinClassDynamicMarker2TwinClassMode: "DETAILED",
          showTwinClassMarker2DataListOptionMode: "DETAILED",
          showTwinClassDynamicMarker2DataListOptionMode: "DETAILED",
        },
      },
      body: body,
    });
  }

  function createDynamicMarkers({
    body,
  }: {
    body: TwinClassDynamicMarkerCreateRq;
  }) {
    return settings.client.POST("/private/twin_class_dynamic_marker/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body: body,
    });
  }

  function duplicate({ body }: { body: TwinClassDuplicateRq }) {
    return settings.client.POST("/private/twin_class/duplicate/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body: body,
    });
  }

  function exportSql({ body }: { body: TwinClassExportSql }) {
    return settings.client.POST("/private/twin_class/export/sql/v1", {
      params: {
        header: getApiDomainHeaders(settings),
      },
      body: body,
      parseAs: "text",
    });
  }

  function searchRules({
    pagination,
    filters,
  }: {
    pagination: PaginationState;
    filters: RuleFilters;
  }) {
    return settings.client.POST(`/private/twin_class_field_rule/search/v1`, {
      params: {
        header: getApiDomainHeaders(settings),
        query: {
          lazyRelation: false,
          showTwinClassFieldRuleMode: "MANAGED",
          showTwinClass2FeaturerMode: "DETAILED",
          showTwinClassField2FeaturerMode: "DETAILED",
          showTwinClassFieldRule2FeaturerMode: "DETAILED",
          limit: pagination.pageSize,
          offset: pagination.pageIndex * pagination.pageSize,
        },
      },
      body: {
        search: {
          ...filters,
        },
      },
    });
  }

  return {
    search,
    count,
    getByKey,
    getById,
    create,
    update,
    getValidHeads,
    getLinks,
    getValidTwinsForLink,
    searchTags,
    searchBySearchId,
    simplifiedSearch,
    searchDynamicMarkers,
    updateDynamicMarkers,
    createDynamicMarkers,
    duplicate,
    exportSql,
    searchRules,
  };
}

export type TwinClassApi = ReturnType<typeof createTwinClassApi>;
