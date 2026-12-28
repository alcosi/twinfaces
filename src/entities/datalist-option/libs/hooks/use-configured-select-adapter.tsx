import { useCallback, useContext } from "react";

import { PrivateApiContext } from "@/shared/api";
import {
  SelectAdapter,
  createConfiguredSelectAdapter,
  isPopulatedString,
  wrapWithPercent,
} from "@/shared/libs";

import { DataListOptionV1, useDatalistOptionSearch } from "../../api";
import { DatalistOptionItem } from "../option-item";

/**
 * Builds option pickers backed by a configured option search (`searchId`), or
 * by the plain option search — limited to `dataListId` when it is known — when
 * there is none or it fails.
 */
export function useDatalistOptionConfiguredSelectAdapterFactory(): (args: {
  searchId?: string;
  /** The search context, passed on as the config delivers it. */
  params?: Record<string, string>;
  dataListId?: string;
}) => SelectAdapter<DataListOptionV1> {
  const api = useContext(PrivateApiContext);
  const { searchDatalistOptions } = useDatalistOptionSearch();

  return useCallback(
    ({ searchId, params, dataListId }) => {
      const nameLike = (query: string) =>
        isPopulatedString(query) ? [wrapWithPercent(query)] : undefined;

      return createConfiguredSelectAdapter<DataListOptionV1>({
        configured: searchId
          ? async (query, pagination) => {
              const { data, error } = await api.datalistOption.searchConfigured(
                {
                  searchId,
                  params,
                  pagination,
                  narrow: { optionI18nLikeList: nameLike(query) },
                }
              );
              if (error || !data) throw new Error("Option search failed");
              return data.options ?? [];
            }
          : undefined,
        fallback: async (query, pagination) =>
          (
            await searchDatalistOptions({
              pagination,
              filters: {
                optionI18nLikeList: nameLike(query),
                dataListIdList: dataListId ? [dataListId] : undefined,
              },
            })
          ).data,
        getById: async (id) =>
          (await searchDatalistOptions({ filters: { idList: [id] } })).data[0],
        getItemKey: (option) => option.id ?? "",
        renderItem: (option) => <DatalistOptionItem option={option} />,
      });
    },
    [api, searchDatalistOptions]
  );
}
