import { User } from "@/entities/user";
import { components } from "@/shared/api/generated/schema";

export type Worklog = components["schemas"]["WorklogV1"];
export type Worklog_DETAILED = Worklog & {
  /** Whom the time is logged for. */
  user?: User;
  /** Who made the entry; differs from `user` when logged for someone else. */
  authorUser?: User;
};

/** A sort rule for `/private/worklog/search/{searchId}/v1`. */
export type WorklogSort = components["schemas"]["WorklogSortV1"];
export type WorklogSortField = WorklogSort["sortField"];

export type WorklogCreate = components["schemas"]["WorklogCreateV1"];
export type WorklogUpdate = components["schemas"]["WorklogUpdateV1"];

export type WorklogAction = NonNullable<Worklog["worklogActions"]>[number];

/** Narrows a configured worklog search (its `narrow`). */
export type WorklogFilters = components["schemas"]["WorklogSearchV1"];

/** One group of entries, with its users from the same response. */
export type WorklogGroup = components["schemas"]["WorklogGroupV1"] & {
  user?: User;
  authorUser?: User;
};
export type WorklogGroupField = NonNullable<
  components["schemas"]["WorklogGroupConfiguredRqV1"]["groupFields"]
>[number];
