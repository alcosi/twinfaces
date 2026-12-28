import { useCallback, useContext } from "react";

import { PrivateApiContext } from "@/shared/api";

import { WorklogFilters, WorklogGroup, WorklogGroupField } from "../types";

/** Counts a configured worklog search by one field, for the grouped table. */
export const useWorklogGroupConfigured = () => {
  const api = useContext(PrivateApiContext);

  const groupWorklogs = useCallback(
    async ({
      searchId,
      params,
      narrow,
      groupField,
      offset,
      limit,
    }: {
      searchId: string;
      params?: Record<string, string>;
      narrow?: WorklogFilters;
      groupField: WorklogGroupField;
      offset?: number;
      limit?: number;
    }): Promise<{ items: WorklogGroup[]; total: number }> => {
      const { data, error } = await api.worklog.groupConfigured({
        searchId,
        params,
        narrow,
        groupField,
        offset,
        limit,
      });
      if (error || !data) {
        throw new Error("Failed to count worklogs due to API error");
      }

      const userMap = data.relatedObjects?.userMap;
      const items = (data.groups ?? []).map((group) => ({
        ...group,
        user: group.userId ? userMap?.[group.userId] : undefined,
        authorUser: group.authorUserId
          ? userMap?.[group.authorUserId]
          : undefined,
      }));
      return { items, total: data.pagination?.total ?? items.length };
    },
    [api]
  );

  return { groupWorklogs };
};
