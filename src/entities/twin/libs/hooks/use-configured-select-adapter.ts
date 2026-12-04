import { useCallback } from "react";

import { Twin_DETAILED } from "@/entities/twin/server";
import {
  SelectAdapter,
  createConfiguredSelectAdapter,
  isPopulatedArray,
  isPopulatedString,
  shortenUUID,
  wrapWithPercent,
} from "@/shared/libs";

import { useTwinFetchByIdV2, useTwinSearch } from "../../api/hooks";

/**
 * Builds twin pickers backed by a configured twin search (`searchId`), or by
 * the plain twin search when there is none or it fails.
 */
export function useTwinConfiguredSelectAdapterFactory(): (args: {
  searchId?: string;
  searchParams?: Record<string, string>;
}) => SelectAdapter<Twin_DETAILED> {
  const { searchTwins, searchTwinBySearchId } = useTwinSearch();
  const { fetchTwinById } = useTwinFetchByIdV2();

  return useCallback(
    ({ searchId, searchParams = {} }) => {
      const nameLike = (query: string) =>
        isPopulatedString(query) ? [wrapWithPercent(query)] : undefined;

      return createConfiguredSelectAdapter<Twin_DETAILED>({
        configured: searchId
          ? async (query, pagination) =>
              (
                await searchTwinBySearchId({
                  searchId,
                  searchParams,
                  pagination,
                  filters: { twinNameLikeList: nameLike(query) },
                })
              ).data
          : undefined,
        fallback: async (query, pagination) =>
          (
            await searchTwins({
              pagination,
              filters: { twinNameLikeList: nameLike(query) },
            })
          ).data,
        getById: async (id) => (await fetchTwinById(id)) as Twin_DETAILED,
        getItemKey: (twin) => twin.id,
        renderItem: ({ aliases, name, id }) => {
          const twinName = isPopulatedString(name) ? name : shortenUUID(id);
          return isPopulatedArray(aliases)
            ? `${aliases.slice(-1)} : ${twinName}`
            : twinName;
        },
      });
    },
    [searchTwins, searchTwinBySearchId, fetchTwinById]
  );
}
