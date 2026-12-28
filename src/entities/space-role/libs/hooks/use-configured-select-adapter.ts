import { useCallback, useContext } from "react";

import { PrivateApiContext } from "@/shared/api";
import {
  SelectAdapter,
  isPopulatedString,
  wrapWithPercent,
} from "@/shared/libs";

import { SpaceRole } from "../../api";

/**
 * Builds pickers over a configured space role search, offering only what it
 * returns: the roles a user can be put in are the backend's call, so there is
 * no unrestricted fallback.
 */
export function useSpaceRoleConfiguredSelectAdapterFactory(): (
  searchId: string,
  /** The search context, re-sent as the config delivers it. */
  params?: Record<string, string>
) => SelectAdapter<SpaceRole> {
  const api = useContext(PrivateApiContext);

  return useCallback(
    (searchId: string, params?: Record<string, string>) => {
      async function load(
        query: string,
        pagination: { pageIndex: number; pageSize: number }
      ) {
        const { data, error } = await api.spaceRole.searchConfigured({
          searchId,
          params,
          pagination,
          narrow: isPopulatedString(query)
            ? { nameI18nLikeList: [wrapWithPercent(query)] }
            : undefined,
        });
        if (error || !data) throw new Error("Space role search failed");
        return data.spaceRoles ?? [];
      }

      return {
        getById: async (id) =>
          (
            await api.spaceRole.searchConfigured({
              searchId,
              params,
              pagination: { pageIndex: 0, pageSize: 1 },
              narrow: { idList: [id] },
            })
          ).data?.spaceRoles?.[0],
        getItems: (query) => load(query, { pageIndex: 0, pageSize: 20 }),
        getItemsPaginated: load,
        getItemKey: (role) => role.id ?? "",
        renderItem: (role) => role.name || role.key || role.id || "",
      };
    },
    [api]
  );
}
