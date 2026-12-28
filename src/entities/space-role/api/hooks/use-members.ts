import { PaginationState } from "@tanstack/react-table";
import { useCallback, useContext } from "react";

import { PagedResponse, PrivateApiContext } from "@/shared/api";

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
 * with their users and roles, all from the one search response.
 */
export function useSpaceRoleUserSearchConfigured() {
  const api = useContext(PrivateApiContext);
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
      const userMap = data.relatedObjects?.userMap;
      const roleMap = data.relatedObjects?.spaceRoleMap as
        | Record<string, SpaceRole>
        | undefined;

      return {
        data: members.map((member) => ({
          ...member,
          user: member.userId ? userMap?.[member.userId] : undefined,
          createdByUser: member.createdByUserId
            ? userMap?.[member.createdByUserId]
            : undefined,
          spaceRole: member.spaceRoleId
            ? roleMap?.[member.spaceRoleId]
            : undefined,
        })),
        pagination: data.pagination ?? {},
      };
    },
    [api]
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
      const userMap = data.relatedObjects?.userMap;
      const items = (data.groups ?? []).map((group) => ({
        ...group,
        count: group.count ?? 0,
        spaceRole: group.spaceRoleId ? roleMap?.[group.spaceRoleId] : undefined,
        user: group.userId ? userMap?.[group.userId] : undefined,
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
