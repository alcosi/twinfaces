import { useCallback } from "react";

import {
  TwinFilters,
  TwinFiltersBySearchId,
  Twin_DETAILED,
} from "@/entities/twin/server";
import {
  SelectAdapterWithFilters,
  createConfiguredSelectAdapter,
  isPopulatedString,
  shortenUUID,
  wrapWithPercent,
} from "@/shared/libs";

import { useTwinFetchByIdV2, useTwinSearch } from "../../api/hooks";

/**
 * Builds twin pickers backed by a configured twin search (`searchId`), or by
 * the plain twin search when there is none or it fails.
 *
 * The picker also takes an extra `narrow` through `setFilters` (e.g. from a
 * cascading filter), ANDed with the configured search.
 */
export function useTwinConfiguredSelectAdapterFactory(): (args: {
  searchId?: string;
  searchParams?: Record<string, string>;
}) => SelectAdapterWithFilters<Twin_DETAILED, TwinFiltersBySearchId> {
  const { searchTwins, searchTwinBySearchId } = useTwinSearch();
  const { fetchTwinById } = useTwinFetchByIdV2();

  return useCallback(
    ({ searchId, searchParams = {} }) => {
      let extra: TwinFiltersBySearchId = {};

      const narrowFor = (query: string): TwinFiltersBySearchId => {
        const twinNameLikeList = [
          ...(isPopulatedString(query) ? [wrapWithPercent(query)] : []),
          ...(extra.twinNameLikeList ?? []),
        ];
        return {
          ...extra,
          twinNameLikeList: twinNameLikeList.length
            ? twinNameLikeList
            : undefined,
        };
      };

      const adapter = createConfiguredSelectAdapter<Twin_DETAILED>({
        configured: searchId
          ? async (query, pagination) =>
              (
                await searchTwinBySearchId({
                  searchId,
                  searchParams,
                  pagination,
                  filters: narrowFor(query),
                })
              ).data
          : undefined,
        fallback: async (query, pagination) =>
          (
            await searchTwins({
              pagination,
              // The plain search takes the same keys a cascade narrows by.
              filters: narrowFor(query) as TwinFilters,
            })
          ).data,
        getById: async (id) => (await fetchTwinById(id)) as Twin_DETAILED,
        getItemKey: (twin) => twin.id,
        renderItem: ({ mainAlias, name, id }) => {
          const twinName = isPopulatedString(name) ? name : shortenUUID(id);
          return isPopulatedString(mainAlias)
            ? `${mainAlias} : ${twinName}`
            : twinName;
        },
      });

      const withFilters: SelectAdapterWithFilters<
        Twin_DETAILED,
        TwinFiltersBySearchId
      > = {
        ...adapter,
        version: 0,
        setFilters: (filters) => {
          extra = filters ?? {};
        },
        getFilters: () => extra,
        // Read as the combobox key: a new value remounts it, dropping the
        // options it loaded under the previous narrow.
        invalidate: () => {
          withFilters.version = (withFilters.version ?? 0) + 1;
        },
      };

      return withFilters;
    },
    [searchTwins, searchTwinBySearchId, fetchTwinById]
  );
}
