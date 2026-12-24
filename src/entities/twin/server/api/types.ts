import { DataListOptionV1 } from "@/entities/datalist-option";
import { TwinClass_DETAILED } from "@/entities/twin-class";
import { TwinFlowTransition } from "@/entities/twin-flow-transition";
import { TwinStatus } from "@/entities/twin-status";
import { TwinFieldUI } from "@/entities/twinField";
import { User } from "@/entities/user";
import { UserGroup } from "@/entities/user-group";
import { components, operations } from "@/shared/api/generated/schema";
import { RequireFields } from "@/shared/libs";

type TwinSchema = components["schemas"]["TwinV2"];

type TwinRelations = {
  /** The twin's icon URL: its own, else its class's (iconResourceId → resourceMap). */
  iconUrl?: string;
  twinClass?: TwinClass_DETAILED;
  status?: TwinStatus;
  authorUser?: User;
  assignerUser?: User;
  ownerUser?: User;
  headTwin?: TwinSchema;
  transitions?: TwinFlowTransition[];
  tags?: DataListOptionV1[];
  markers?: DataListOptionV1[];
  flavor?: DataListOptionV1;
  // Forward-linked twins resolved from links.forwardLinks + relatedObjects.twinMap
  forwardLinkedTwins?: TwinSchema[];
  // Owner user's groups resolved from user.userGroupIds + relatedObjects.userGroupMap
  ownerUserGroups?: UserGroup[];
};

export type Twin = TwinSchema & TwinRelations;

export type Twin_HYDRATED = Omit<Twin, "fields"> & {
  fields?: {
    [key: string]: TwinFieldUI;
  };
  fieldRules?: Record<string, unknown>;

  // TODO: implement selfFields, inheritedFields, and allFields (combined)
  // selfFields?: Record<string, unknown>;
  // inheritedFields?: Record<string, unknown>;
  // fields?: Record<string, unknown>; | allFields?: Record<string, unknown>;
};

export type Twin_SHORT = RequireFields<
  Twin,
  | "id"
  | "name"
  | "assignerUserId"
  | "authorUserId"
  | "markerIdList"
  | "statusId"
  | "tagIdList"
  | "twinClassId"
>;

export type Twin_DETAILED = RequireFields<
  Twin_SHORT,
  "twinClass" | "createdAt" | "headTwinId" | "tags"
> &
  Twin_HYDRATED & {
    subordinates?: TwinClass_DETAILED[];
  };

export type TwinCreateRq = RequireFields<
  components["schemas"]["TwinCreateRqV2"],
  "classId"
>;
export type TwinCreateRsV1 = components["schemas"]["TwinCreateRsV1"];
export type TwinUpdateRq = components["schemas"]["TwinUpdateRqV1"];
export type TwinViewQuery = operations["twinViewV2"]["parameters"]["query"];
export type TwinTagManageV1 = TwinUpdateRq["tagsUpdate"];

export type TwinLinkAddRqV1 = components["schemas"]["TwinLinkAddRqV1"];

export type TwinAttachmentCreateRq =
  components["schemas"]["AttachmentCreateRqV1"];

// ===== Filters =====
export type TwinFilterKeys =
  | "twinIdList"
  | "twinNameLikeList"
  | "twinClassIdList"
  | "statusIdList"
  | "descriptionLikeList"
  | "twinClassExtendsHierarchyContainsIdList"
  | "headTwinIdList"
  | "createdByUserIdList"
  | "assignerUserIdList"
  | "fields"
  | "createdAt"
  | "flavorDataListOptionIdList"
  | "mainAliasList"
  | "externalIdList";

export type TwinFilters = Partial<
  Pick<components["schemas"]["TwinSearchRqV1"], TwinFilterKeys>
>;
export type TwinSimpleFilters = components["schemas"]["TwinSearchSimpleV1"];
/**
 * The `narrow` of a configured twin search. It takes the whole extended search
 * (e.g. `fieldsFilter`, `externalIdList`), not only the keys the plain twin
 * table filters by.
 */
export type TwinFiltersBySearchId = Partial<
  components["schemas"]["TwinSearchExtendedV1"]
>;
/** A sort rule of a configured twin search. */
export type TwinSortBySearchId = components["schemas"]["TwinSortV1"];
// ===== Filters =====
