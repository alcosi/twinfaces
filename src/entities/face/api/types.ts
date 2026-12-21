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
  components["schemas"]["FaceNB001v1"],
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
  components["schemas"]["FaceNB001BreadcrumbsItemV1"] & WithTargetUrl;
export type FaceNB001MenuItem = Redefine<
  components["schemas"]["FaceNB001MenuItemV1"],
  {
    children?: FaceNB001MenuItem[];
  }
> &
  WithTargetUrl;

export type FacePG001 = components["schemas"]["FacePG001v1"];
export type FacePG001Widget = components["schemas"]["FacePG001WidgetV1"];
export type FacePG002 = components["schemas"]["FacePG002v1"];
export type FacePG002Widget = components["schemas"]["FacePG002WidgetV1"];

export type FaceWT001 = components["schemas"]["FaceWT001v1"];
export type FaceWT001Column = components["schemas"]["FaceWT001ColumnV1"];
export type FaceWT001FilterForm =
  components["schemas"]["FaceWT001FilterFormV1"];
export type FaceWT001FilterFormField =
  components["schemas"]["FaceWT001FilterFormFieldV1"];
export type FaceWT001Grouping = components["schemas"]["FaceWT001GroupingV1"];
export type FaceWT001CreateForm =
  components["schemas"]["FaceWT001CreateFormV1"];
export type FaceWT001CreateFormField =
  components["schemas"]["FaceWT001CreateFormFieldV1"];
export type FaceWT002 = components["schemas"]["FaceWT002v1"];
export type FaceWT003 = components["schemas"]["FaceWT003DTOv1"];
export type FaceWT004 = components["schemas"]["FaceWT004v1"];
export type FaceWT005 = components["schemas"]["FaceWT005v1"];
export type FaceWT006 = components["schemas"]["FaceWT006v2"];
export type FaceWT007 = components["schemas"]["FaceWT007v1"];
export type FaceWT008 = components["schemas"]["FaceWT008v1"];
export type FaceWT010 = components["schemas"]["FaceWT010v1"];
export type FaceWT011 = components["schemas"]["FaceWT011v1"];
export type FaceWT011Column = components["schemas"]["FaceWT011ColumnV1"];
export type FaceWT011Section = components["schemas"]["FaceWT011SectionV1"];
export type FaceWT011Row = components["schemas"]["FaceWT011RowV1"];
export type FaceWT011Field = components["schemas"]["FaceWT011FieldV1"];
export type FaceTC001 = components["schemas"]["FaceTC001v1"];

export type FaceWT002Button = components["schemas"]["FaceWT002ButtonV1"];

export type FaceWT007Button = components["schemas"]["FaceWT007ButtonV1"];

export type FaceWT001ViewRs = components["schemas"]["FaceWT001ViewRsV1"];
export type FaceWT002ViewRs = components["schemas"]["FaceWT002ViewRsV1"];
export type FaceWT003ViewRs = components["schemas"]["FaceWT003ViewRsV1"];
export type FaceWT004ViewRs = components["schemas"]["FaceWT004ViewRsV1"];
export type FaceWT005ViewRs = components["schemas"]["FaceWT005ViewRsV1"];
export type FaceWT006ViewRs = components["schemas"]["FaceWT006ViewRsV2"];
export type FaceWT007ViewRs = components["schemas"]["FaceWT007ViewRsV1"];
export type FaceWT008ViewRs = components["schemas"]["FaceWT008ViewRsV1"];
export type FaceWT010ViewRs = components["schemas"]["FaceWT010ViewRsV1"];
export type FaceWT011ViewRs = components["schemas"]["FaceWT011ViewRsV1"];
export type FaceTC001ViewRs = components["schemas"]["FaceTC001ViewRsV1"];
