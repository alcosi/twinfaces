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

/**
 * Builds user pickers backed by a configured user search (`searchId`), or by
 * the domain user search when there is none or it fails.
 */
export function useUserConfiguredSelectAdapterFactory(): (
  searchId?: string
) => SelectAdapter<User> {
  const api = useContext(PrivateApiContext);
  const { searchUsers } = useDomainUserSearchV1();

  return useCallback(
    (searchId?: string) => {
      async function searchDomain(
        filters: { nameLikeList?: string[]; userIdList?: string[] },
        pagination: { pageIndex: number; pageSize: number }
      ): Promise<User[]> {
        const { data } = await searchUsers({ pagination, filters });
        return data.map((item) => item.user);
      }

      return createConfiguredSelectAdapter<User>({
        configured: searchId
          ? async (query, pagination) => {
              const { data, error } = await api.user.searchConfigured({
                searchId,
                pagination,
                narrow: isPopulatedString(query)
                  ? { userNameLikeList: [wrapWithPercent(query)] }
                  : undefined,
              });
              if (error || !data) throw new Error("User search failed");
              return data.users ?? [];
            }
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
        getById: async (id) =>
          (
            await searchDomain(
              { userIdList: [id] },
              { pageIndex: 0, pageSize: 1 }
            )
          )[0],
        getItemKey: (user) => user.id ?? "",
        renderItem: (user) => (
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
        ),
      });
    },
    [api, searchUsers]
  );
}
