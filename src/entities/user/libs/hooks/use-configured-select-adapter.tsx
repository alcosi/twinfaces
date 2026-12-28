import { UserIcon } from "lucide-react";
import { useCallback, useContext } from "react";

import { PrivateApiContext } from "@/shared/api";
import {
  SelectAdapter,
  createConfiguredSelectAdapter,
  isPopulatedString,
  wrapWithPercent,
} from "@/shared/libs";
import { Avatar } from "@/shared/ui";

import { User, useDomainUserSearchV1 } from "../../api";

type ConfiguredUserSearchOptions = {
  /** The search context, passed on as the config delivers it. */
  params?: Record<string, string>;
  /**
   * Offer only what the configured search returns: when it fails, the picker
   * shows nothing rather than every user of the domain. For pickers whose
   * choice the backend restricts (e.g. whom time may be logged for).
   */
  strict?: boolean;
};

/**
 * Builds user pickers backed by a configured user search (`searchId`), or by
 * the domain user search when there is none or it fails (unless `strict`).
 */
export function useUserConfiguredSelectAdapterFactory(): (
  searchId?: string,
  options?: ConfiguredUserSearchOptions
) => SelectAdapter<User> {
  const api = useContext(PrivateApiContext);
  const { searchUsers } = useDomainUserSearchV1();

  return useCallback(
    (searchId?: string, options?: ConfiguredUserSearchOptions) => {
      async function searchDomain(
        filters: { nameLikeList?: string[]; userIdList?: string[] },
        pagination: { pageIndex: number; pageSize: number }
      ): Promise<User[]> {
        const { data } = await searchUsers({ pagination, filters });
        return data.map((item) => item.user);
      }

      async function searchConfigured(
        id: string,
        query: string,
        pagination: { pageIndex: number; pageSize: number }
      ): Promise<User[]> {
        const { data, error } = await api.user.searchConfigured({
          searchId: id,
          params: options?.params,
          pagination,
          narrow: isPopulatedString(query)
            ? { userNameLikeList: [wrapWithPercent(query)] }
            : undefined,
        });
        if (error || !data) throw new Error("User search failed");
        return data.users ?? [];
      }

      // Resolves a selected id for display only; it adds no choices.
      const getById = async (id: string) =>
        (
          await searchDomain(
            { userIdList: [id] },
            { pageIndex: 0, pageSize: 1 }
          )
        )[0];
      const getItemKey = (user: User) => user.id ?? "";
      const renderItem = (user: User) => (
        <div className="flex gap-2">
          <div className="flex grow">
            {isPopulatedString(user.avatar) ? (
              <Avatar url={user.avatar} size="sm" />
            ) : (
              <UserIcon className="h-4 w-4" />
            )}
          </div>
          <span className="truncate">{user.fullName}</span>
        </div>
      );

      if (options?.strict && searchId) {
        return {
          getById,
          getItems: (query) =>
            searchConfigured(searchId, query, { pageIndex: 0, pageSize: 10 }),
          getItemsPaginated: (query, pagination) =>
            searchConfigured(searchId, query, pagination),
          getItemKey,
          renderItem,
        };
      }

      return createConfiguredSelectAdapter<User>({
        configured: searchId
          ? (query, pagination) => searchConfigured(searchId, query, pagination)
          : undefined,
        fallback: (query, pagination) =>
          searchDomain(
            {
              nameLikeList: isPopulatedString(query)
                ? [wrapWithPercent(query)]
                : undefined,
            },
            pagination
          ),
        getById,
        getItemKey,
        renderItem,
      });
    },
    [api, searchUsers]
  );
}
