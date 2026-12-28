import { BusinessAccount } from "@/entities/business-account";
import { PermissionSchema } from "@/entities/permission-schema";
import { TwinClass_DETAILED } from "@/entities/twin-class";
import { User } from "@/entities/user";
import type { components } from "@/shared/api/generated/schema";

export type PermissionGrantSpaceRole =
  components["schemas"]["PermissionGrantSpaceRoleV1"] & {
    spaceRole?: SpaceRole;
    permissionSchema?: PermissionSchema;
    grantedByUser?: User;
  };
export type PermissionGrantSpaceRole_DETAILED =
  Required<PermissionGrantSpaceRole>;

export type PermissionGrantSpaceRoleFilters =
  components["schemas"]["PermissionGrantSpaceRoleSearchRqV1"];
export type SpaceRoleSearchRq = components["schemas"]["SpaceRoleSearchRqV1"];
/** Inner payload of a search request — filters live under its `search` key. */
export type SpaceRoleFilters = components["schemas"]["SpaceRoleSearchV1"];

export type SpaceRole = components["schemas"]["SpaceRoleV1"];

export type SpaceRole_DETAILED = SpaceRole & {
  twinClass?: TwinClass_DETAILED;
  businessAccount?: BusinessAccount;
};

export type SpaceRoleFilterKeys =
  | "idList"
  | "keyLikeList"
  | "twinClassIdList"
  | "businessAccountIdList"
  | "nameI18nLikeList"
  | "descriptionI18nLikeList";

export type SpaceRoleFilter = Partial<
  Pick<SpaceRoleFilters, SpaceRoleFilterKeys>
>;

export type SpaceRoleSortField = NonNullable<SpaceRoleSearchRq["sortField"]>;

export type SpaceRoleCountRq = components["schemas"]["SpaceRoleGroupRqV1"];

export type SpaceRoleCountGroupField = NonNullable<
  SpaceRoleCountRq["groupFields"]
>[number];

export type SpaceRoleCreateRq = components["schemas"]["SpaceRoleCreateRqV1"];
export type SpaceRoleUpdateRq = components["schemas"]["SpaceRoleUpdateRqV1"];

/** A user in a space role of a twin (the twin is the space). */
export type SpaceRoleUser = components["schemas"]["SpaceRoleUserV1"];
export type SpaceRoleUser_DETAILED = SpaceRoleUser & {
  user?: User;
  spaceRole?: SpaceRole;
  createdByUser?: User;
};

/** The `narrow` of a configured space-role-user search. */
export type SpaceRoleUserFilters =
  components["schemas"]["SpaceRoleUserSearchV1"];
export type SpaceRoleUserSort = components["schemas"]["SpaceRoleUserSortV1"];
export type SpaceRoleUserSortField = SpaceRoleUserSort["sortField"];

export type SpaceRoleUserGroupField = NonNullable<
  components["schemas"]["SpaceRoleUsersGroupConfiguredRqV1"]["groupFields"]
>[number];
/** One group of members, with its role and user from the same response. */
export type SpaceRoleUserGroup =
  components["schemas"]["SpaceRoleUsersGroupV1"] & {
    spaceRole?: SpaceRole;
    user?: User;
  };
