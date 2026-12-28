import { PaginationState } from "@tanstack/react-table";
import { useCallback, useContext } from "react";

import { PagedResponse, PrivateApiContext } from "@/shared/api";

import { hydrateWorklogFromMap } from "../../libs/helpers";
import { WorklogFilters, WorklogSort, Worklog_DETAILED } from "../types";

export const useWorklogSearchConfigured = () => {
  const api = useContext(PrivateApiContext);

  const searchWorklogsConfigured = useCallback(
    async ({
      searchId,
      params,
      narrow,
      sorts,
      pagination,
    }: {
      searchId: string;
      params?: Record<string, string>;
      narrow?: WorklogFilters;
      sorts?: WorklogSort[];
      pagination: PaginationState;
    }): Promise<PagedResponse<Worklog_DETAILED>> => {
      const { data, error } = await api.worklog.searchConfigured({
        searchId,
        params,
        narrow,
        sorts,
        pagination,
      });

      if (error || !data) {
        throw new Error("Failed to fetch worklogs due to API error");
      }

      return {
        data:
          data.worklogs?.map((dto) =>
            hydrateWorklogFromMap(dto, data.relatedObjects)
          ) ?? [],
        pagination: data.pagination ?? {},
      };
    },
    [api]
  );

  return { searchWorklogsConfigured };
};
