import { PaginationState } from "@tanstack/react-table";
import { useCallback, useContext } from "react";

import {
  TwinFilters,
  TwinFiltersBySearchId,
  Twin_DETAILED,
  hydrateTwinFromMap,
} from "@/entities/twin/server";
import { PagedResponse, PrivateApiContext, SortV1 } from "@/shared/api";

export const useTwinSearch = () => {
  const api = useContext(PrivateApiContext);

  const searchTwins = useCallback(
    async ({
      pagination = { pageIndex: 0, pageSize: 10 },
      filters,
      sort,
    }: {
      pagination?: PaginationState;
      filters?: TwinFilters;
      sort?: SortV1;
    }): Promise<PagedResponse<Twin_DETAILED>> => {
      try {
        const { data, error } = await api.twin.search({
          pagination,
          filters,
          sort,
        });

        if (error) {
          throw new Error("Failed to fetch twins due to API error");
        }

        if (!data) {
          throw new Error("Response has no data");
        }
        const twinList =
          data?.twinList?.map((dto) =>
            hydrateTwinFromMap<Twin_DETAILED>(dto, data.relatedObjects)
          ) ?? [];

        return { data: twinList, pagination: data.pagination ?? {} };
      } catch {
        throw new Error("An error occurred while fetching twins");
      }
    },
    [api]
  );

  const searchTwinBySearchId = useCallback(
    async ({
      searchId,
      searchParams,
      pagination = { pageIndex: 0, pageSize: 10 },
      filters,
      sort,
    }: {
      searchId: string;
      searchParams: Record<string, string>;
      pagination?: PaginationState;
      filters?: TwinFiltersBySearchId;
      sort?: SortV1;
    }): Promise<PagedResponse<Twin_DETAILED>> => {
      try {
        const { data, error } = await api.twin.searchBySearchId({
          path: {
            searchId,
          },
          query: {
            offset: pagination.pageIndex * pagination.pageSize,
            limit: pagination.pageSize,
          },
          body: {
            params: searchParams,
            narrow: filters,
          },
          // Same single active sort as the plain search; a field is named by
          // its TwinClassFieldId.
          sorts: sort?.field
            ? [
                {
                  twinClassFieldId: sort.field,
                  sortDirection: sort.direction ?? "ASC",
                },
              ]
            : undefined,
        });

        if (error) {
          throw new Error(
            "Failed to fetch twins by search id due to API error"
          );
        }

        if (!data) {
          throw new Error("Response has no data");
        }
        const twinList =
          data?.twinList?.map((dto) =>
            hydrateTwinFromMap<Twin_DETAILED>(dto, data.relatedObjects)
          ) ?? [];

        return { data: twinList, pagination: data.pagination ?? {} };
      } catch {
        throw new Error("An error occurred while fetching twins by search Id");
      }
    },
    [api]
  );

  return { searchTwins, searchTwinBySearchId };
};
