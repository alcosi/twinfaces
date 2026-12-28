import { PaginationState } from "@tanstack/react-table";
import { useCallback, useContext } from "react";

import { User, useDomainUserSearchV1 } from "@/entities/user";
import { PagedResponse, PrivateApiContext } from "@/shared/api";
import { isPopulatedString } from "@/shared/libs";

import {
  SpaceRole,
  SpaceRoleUserFilters,
  SpaceRoleUserGroup,
  SpaceRoleUserGroupField,
  SpaceRoleUserSort,
  SpaceRoleUser_DETAILED,
} from "../types";

type ConfiguredSearch = {
  searchId: string;
  /** The search context, re-sent as the config delivers it. */
  params?: Record<string, string>;
  narrow?: SpaceRoleUserFilters;
};

/**
 * The members of a twin (users in its space roles) by a configured search,
 * with their users and roles. The search response carries the roles; users it
 * does not bring along are looked up in one request per page.
 */
export function useSpaceRoleUserSearchConfigured() {
  const api = useContext(PrivateApiContext);
  const { searchUsers } = useDomainUserSearchV1();

  const searchMembers = useCallback(
    async ({
      searchId,
      params,
      narrow,
      sorts,
      pagination,
    }: ConfiguredSearch & {
      sorts?: SpaceRoleUserSort[];
      pagination: PaginationState;
    }): Promise<PagedResponse<SpaceRoleUser_DETAILED>> => {
      const { data, error } = await api.spaceRole.searchUsersConfigured({
        searchId,
        params,
        narrow,
        sorts,
        pagination,
      });
      if (error || !data) {
        throw new Error("Failed to fetch members due to API error");
      }

      const members = data.spaceRoleUsers ?? [];
      const userMap: Record<string, User | undefined> = {
        ...data.relatedObjects?.userMap,
      };

      const missing = [
        ...new Set(
          members
            .flatMap((member) => [member.userId, member.createdByUserId])
            .filter(isPopulatedString)
            .filter((id) => !userMap[id])
        ),
      ];
      if (missing.length > 0) {
        try {
          const found = await searchUsers({
            filters: { userIdList: missing },
            pagination: { pageIndex: 0, pageSize: missing.length },
          });
          for (const { user } of found.data) {
            if (user?.id) userMap[user.id] = user;
          }
        } catch {
          // Members still list, by id, without their users.
        }
      }

      const roleMap = data.relatedObjects?.spaceRoleMap as
        | Record<string, SpaceRole>
        | undefined;

      return {
        data: members.map((member) => ({
          ...member,
          user: member.userId ? userMap[member.userId] : undefined,
          createdByUser: member.createdByUserId
            ? userMap[member.createdByUserId]
            : undefined,
          spaceRole: member.spaceRoleId
            ? roleMap?.[member.spaceRoleId]
            : undefined,
        })),
        pagination: data.pagination ?? {},
      };
    },
    [api, searchUsers]
  );

  return { searchMembers };
}

/** Member counts by one field (role, user, twin) over a configured search. */
export function useSpaceRoleUserGroupConfigured() {
  const api = useContext(PrivateApiContext);

  const groupMembers = useCallback(
    async ({
      searchId,
      params,
      narrow,
      groupField,
      offset,
      limit,
    }: ConfiguredSearch & {
      groupField: SpaceRoleUserGroupField;
      offset?: number;
      limit?: number;
    }): Promise<{ items: SpaceRoleUserGroup[]; total: number }> => {
      const { data, error } = await api.spaceRole.groupUsersConfigured({
        searchId,
        params,
        narrow,
        groupField,
        offset,
        limit,
      });
      if (error || !data) {
        throw new Error("Failed to count members due to API error");
      }

      const roleMap = data.relatedObjects?.spaceRoleMap as
        | Record<string, SpaceRole>
        | undefined;
      const items = (data.groups ?? []).map((group) => ({
        ...group,
        count: group.count ?? 0,
        spaceRole: group.spaceRoleId ? roleMap?.[group.spaceRoleId] : undefined,
      }));

      return { items, total: data.pagination?.total ?? items.length };
    },
    [api]
  );

  return { groupMembers };
}

/** Adds users to a twin's space role, or removes them from it. */
export function useSpaceRoleUsersManage() {
  const api = useContext(PrivateApiContext);

  const manageMembers = useCallback(
    async (args: {
      spaceId: string;
      roleId: string;
      enter?: string[];
      exit?: string[];
    }) => {
      const { error } = await api.spaceRole.manageUsers(args);
      if (error) throw new Error("Failed to update the members of the role");
    },
    [api]
  );

  return { manageMembers };
}
