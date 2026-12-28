import { components, operations } from "@/shared/api/generated/schema";
import { Redefine, RequireFields } from "@/shared/libs";

// type FaceVariants = "nb001" | "pg001" | "wt001";

export type FaceViewQuery = operations["faceViewV1"]["parameters"]["query"];

export type Face = components["schemas"]["FaceV1"];
export type Face_SHORT = RequireFields<Face, "id" | "component">;
export type Face_DETAILED = RequireFields<
  Face_SHORT,
  "name" | "description" | "createdAt" | "createdByUserId"
>;

export type FaceNB001 = Redefine<
  components["schemas"]["FaceConfigNB001v1"],
  {
    userAreaMenuItems?: FaceNB001MenuItem[];
    breadcrumbs?: FaceNB001BreadcrumbsItem[];
  }
>;
/**
 * `targetUrl` is not sent by the backend: the FE builds it from the target
 * twin's `mainAlias` (`relatedObjects.twinMap`) when the navbar is loaded.
 */
type WithTargetUrl = { targetUrl?: string };

export type FaceNB001BreadcrumbsItem =
  components["schemas"]["FaceConfigNB001BreadcrumbsItemV1"] & WithTargetUrl;
export type FaceNB001MenuItem = Redefine<
  components["schemas"]["FaceConfigNB001MenuItemV1"],
  {
    children?: FaceNB001MenuItem[];
  }
> &
  WithTargetUrl;

export type FacePG001 = components["schemas"]["FaceConfigPG001v1"];
export type FacePG001Widget = components["schemas"]["FaceConfigPG001WidgetV1"];
export type FacePG002 = components["schemas"]["FaceConfigPG002v1"];
export type FacePG002Widget = components["schemas"]["FaceConfigPG002WidgetV1"];

export type FaceWT001 = components["schemas"]["FaceConfigWT001v1"];
export type FaceWT001Column = components["schemas"]["FaceConfigWT001ColumnV1"];
export type FaceWT001FilterForm =
  components["schemas"]["FaceConfigWT001FilterFormV1"];
export type FaceWT001FilterFormField =
  components["schemas"]["FaceConfigWT001FilterFormFieldV1"];
export type FaceWT001Grouping =
  components["schemas"]["FaceConfigWT001GroupingV1"];
export type FaceWT001CreateForm =
  components["schemas"]["FaceConfigWT001CreateFormV1"];
export type FaceWT001CreateFormField =
  components["schemas"]["FaceConfigWT001CreateFormFieldV1"];
export type FaceWT002 = components["schemas"]["FaceConfigWT002v1"];
export type FaceWT003 = components["schemas"]["FaceConfigWT003DTOv1"];
export type FaceWT004 = components["schemas"]["FaceConfigWT004v1"];
export type FaceWT005 = components["schemas"]["FaceConfigWT005v1"];
export type FaceWT006 = components["schemas"]["FaceConfigWT006v2"];
export type FaceWT007 = components["schemas"]["FaceConfigWT007v1"];
export type FaceWT008 = components["schemas"]["FaceConfigWT008v1"];
export type FaceWT010 = components["schemas"]["FaceConfigWT010v1"];
export type FaceWT011 = components["schemas"]["FaceConfigWT011v1"];
export type FaceWT011Column = components["schemas"]["FaceConfigWT011ColumnV1"];
export type FaceWT011Section =
  components["schemas"]["FaceConfigWT011SectionV1"];
export type FaceWT011Row = components["schemas"]["FaceConfigWT011RowV1"];
export type FaceWT011Field = components["schemas"]["FaceConfigWT011FieldV1"];
export type FaceWT012 = components["schemas"]["FaceConfigWT012v1"];
export type FaceWT013 = components["schemas"]["FaceConfigWT013v1"];
export type FaceTC001 = components["schemas"]["FaceConfigTC001v1"];

export type FaceWT002Button = components["schemas"]["FaceConfigWT002ButtonV1"];

export type FaceWT007Button = components["schemas"]["FaceConfigWT007ButtonV1"];

export type FaceWT001ViewRs = components["schemas"]["FaceConfigWT001ViewRsV1"];
export type FaceWT002ViewRs = components["schemas"]["FaceConfigWT002ViewRsV1"];
export type FaceWT003ViewRs = components["schemas"]["FaceConfigWT003ViewRsV1"];
export type FaceWT004ViewRs = components["schemas"]["FaceConfigWT004ViewRsV1"];
export type FaceWT005ViewRs = components["schemas"]["FaceConfigWT005ViewRsV1"];
export type FaceWT006ViewRs = components["schemas"]["FaceConfigWT006ViewRsV2"];
export type FaceWT007ViewRs = components["schemas"]["FaceConfigWT007ViewRsV1"];
export type FaceWT008ViewRs = components["schemas"]["FaceConfigWT008ViewRsV1"];
export type FaceWT010ViewRs = components["schemas"]["FaceConfigWT010ViewRsV1"];
export type FaceWT011ViewRs = components["schemas"]["FaceConfigWT011ViewRsV1"];
export type FaceWT012ViewRs = components["schemas"]["FaceConfigWT012ViewRsV1"];
export type FaceWT013ViewRs = components["schemas"]["FaceConfigWT013ViewRsV1"];
export type FaceTC001ViewRs = components["schemas"]["FaceConfigTC001ViewRsV1"];
