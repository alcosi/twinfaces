import { cache } from "react";

import { getAuthHeaders } from "@/entities/face";

import { READABLE_TWIN_ALIAS_MODE, isTwinIdRef } from "../../libs/url";
import { fetchTwinByAlias, fetchTwinById } from "./api-service";
import { TwinViewQuery, Twin_DETAILED } from "./types";

const TWIN_PAGE_QUERY = {
  showTwinMode: "DETAILED",
  showTwin2TwinClassMode: "DETAILED",
  showTwinClassPage2FaceMode: "DETAILED",
  showTwin2FaceMode: "DETAILED",
  showTwinAliasMode: READABLE_TWIN_ALIAS_MODE,
} as const satisfies TwinViewQuery;

/**
 * Step 1 of the Routing flow: resolves the twin a URL segment addresses — by
 * id when it is a UUID, otherwise by alias. Cached per request, so the twin
 * page layout and its content share one API call.
 *
 * Throws `NotFoundError` for an unknown id/alias (TWIN_ALIAS_UNKNOWN → 404).
 */
export const resolveTwinPage = cache(async (twinRef: string) => {
  const header = await getAuthHeaders();
  const options = { header, query: TWIN_PAGE_QUERY };

  return isTwinIdRef(twinRef)
    ? fetchTwinById<Twin_DETAILED>(twinRef, options)
    : fetchTwinByAlias<Twin_DETAILED>(twinRef, options);
});
