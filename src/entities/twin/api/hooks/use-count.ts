import { useCallback, useContext } from "react";

import { TwinClass_DETAILED } from "@/entities/twin-class";
import { TwinStatus } from "@/entities/twin-status";
import {
  TwinFilters,
  TwinFiltersBySearchId,
  Twin_DETAILED,
} from "@/entities/twin/server";
import { User } from "@/entities/user";
import { CountResult, PrivateApiContext, RelatedObjects } from "@/shared/api";

/**
 * The raw grouped-count rows the endpoint returns. Each row carries the count
 * plus the static projection matching the requested `groupField`; a group by
 * a class field comes as `groupedFieldValues` — `{ [fieldId]: value }`, `{}`
 * for the "not set" group.
 */
type RawTwinCount = {
  groupedFieldValues?: Record<string, unknown>;
  count?: number;
  twinClassId?: string;
  twinStatusId?: string;
  ownerBusinessAccountId?: string;
  ownerUserId?: string;
  createdByUserId?: string;
  assignerUserId?: string;
  headTwinId?: string;
};

/** A single server-aggregated group, hydrated with its related entity. */
export type TwinCountGroup = RawTwinCount & {
  count: number;
  twinClass?: TwinClass_DETAILED;
  status?: TwinStatus;
  ownerUser?: User;
  createdByUser?: User;
  assignerUser?: User;
  headTwin?: Twin_DETAILED;
  /**
   * The objects behind `groupedFieldValues` the response related — a data
   * list option, user or twin — keyed by field id.
   */
  groupedObjects?: Record<string, unknown>;
};

export function useTwinCount() {
  const api = useContext(PrivateApiContext);

  const countTwins = useCallback(
    async ({
      filters = {},
      groupField,
      offset,
      limit,
      sortAsc = false,
    }: {
      filters?: TwinFilters;
      groupField: string;
      offset?: number;
      limit?: number;
      sortAsc?: boolean;
    }): Promise<CountResult<TwinCountGroup>> => {
      try {
        const { data, error } = await api.twin.count({
          filters,
          groupFields: [groupField],
          offset,
          limit,
          sortAsc,
        });

        if (error) {
          throw new Error("Failed to count twins due to API error");
        }

        if (!data) {
          throw new Error("Response has no data");
        }

        const items = hydrateTwinGroups(
          (data.groups ?? []) as RawTwinCount[],
          data.relatedObjects
        );

        return { items, total: data.pagination?.total ?? items.length };
      } catch {
        throw new Error("An error occured while counting twins");
      }
    },
    [api]
  );

  // Grouped counts over a configured search: the same groups as `countTwins`
  // but for the rows that search returns under the given narrow.
  const countTwinsBySearchId = useCallback(
    async ({
      searchId,
      searchParams,
      filters,
      groupField,
      offset,
      limit,
    }: {
      searchId: string;
      searchParams?: Record<string, string>;
      filters?: TwinFiltersBySearchId;
      groupField: string;
      offset?: number;
      limit?: number;
    }): Promise<CountResult<TwinCountGroup>> => {
      const { data, error } = await api.twin.groupBySearchId({
        searchId,
        params: searchParams,
        narrow: filters,
        groupFields: [groupField],
        offset,
        limit,
      });

      if (error || !data) {
        throw new Error("Failed to count twins by search id");
      }

      const items = hydrateTwinGroups(
        (data.groups ?? []) as RawTwinCount[],
        data.relatedObjects
      );

      return { items, total: data.pagination?.total ?? items.length };
    },
    [api]
  );

  return { countTwins, countTwinsBySearchId };
}

function hydrateTwinGroups(
  groups: RawTwinCount[],
  related?: RelatedObjects
): TwinCountGroup[] {
  return groups.map((group) => ({
    ...group,
    count: group.count ?? 0,
    twinClass:
      group.twinClassId && related?.twinClassMap
        ? (related.twinClassMap[group.twinClassId] as TwinClass_DETAILED)
        : undefined,
    status:
      group.twinStatusId && related?.statusMap
        ? (related.statusMap[group.twinStatusId] as TwinStatus)
        : undefined,
    ownerUser:
      group.ownerUserId && related?.userMap
        ? (related.userMap[group.ownerUserId] as User)
        : undefined,
    createdByUser:
      group.createdByUserId && related?.userMap
        ? (related.userMap[group.createdByUserId] as User)
        : undefined,
    assignerUser:
      group.assignerUserId && related?.userMap
        ? (related.userMap[group.assignerUserId] as User)
        : undefined,
    headTwin:
      group.headTwinId && related?.twinMap
        ? (related.twinMap[group.headTwinId] as Twin_DETAILED)
        : undefined,
    groupedObjects: hydrateGroupedObjects(group.groupedFieldValues, related),
  }));
}

function hydrateGroupedObjects(
  values: Record<string, unknown> | undefined,
  related?: RelatedObjects
): Record<string, unknown> | undefined {
  if (!values || !related) return undefined;

  const result: Record<string, unknown> = {};
  for (const [fieldId, value] of Object.entries(values)) {
    if (typeof value !== "string") continue;
    const object =
      related.dataListsOptionMap?.[value] ??
      related.userMap?.[value] ??
      related.twinMap?.[value];
    if (object) result[fieldId] = object;
  }
  return result;
}
