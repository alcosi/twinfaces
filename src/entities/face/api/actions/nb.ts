"use server";

import { cache } from "react";

import { fetchCurrentDomain } from "@/entities/domain/api/actions";
import { apiFromRequest } from "@/entities/user/server";
import { toApiError } from "@/shared/api";
import { HttpError, UnauthorizedError, isUndefined } from "@/shared/libs";

import { attachNavbarTargetUrls, getAuthHeaders } from "../../libs";
import { FaceNB001 } from "../types";

/**
 * Domain-default navbar, for screens without a current twin (admin area,
 * profile, …). Twin pages load theirs with `fetchTwinNavbarFace`.
 */
export async function fetchSidebarFace(): Promise<FaceNB001> {
  const { domain } = await fetchCurrentDomain();

  if (isUndefined(domain?.navbarFaceId))
    throw new Error("Navbar id is not found");

  return await fetchNavbarFaceCached(domain.navbarFaceId, undefined, false);
}

/**
 * Navbar of a twin page (Routing, step 3): `navbarFaceId` comes from the twin
 * DTO (twin → class → inherited → domain chain, resolved by the backend), and
 * `twinId` drives variant selection, per-item visibility, breadcrumbs and
 * `activeMenuItemId`. Call it once per page, always with the twin.
 *
 * A broken breadcrumbs config fails the whole response on the backend (e.g.
 * 12602, a required twin pointer with no target): then the navbar is loaded
 * again without the breadcrumb twins, keeping the twin-level menu; the active
 * item is found by the `targetTwinId` fallback. Since TWINS-981 the backend
 * always serves the breadcrumbs themselves, so the retry helps only when the
 * failure came from their twins.
 */
export async function fetchTwinNavbarFace(
  navbarFaceId: string,
  twinId: string
): Promise<FaceNB001> {
  try {
    return await fetchNavbarFaceCached(navbarFaceId, twinId, true);
  } catch (error) {
    if (error instanceof UnauthorizedError) throw error;

    console.warn(
      `[NB001] navbar ${navbarFaceId} with breadcrumbs failed for twin ${twinId}; retrying without breadcrumbs:`,
      error instanceof HttpError ? error.details : error
    );

    return fetchNavbarFaceCached(navbarFaceId, twinId, false);
  }
}

// Per-request dedupe: the twin page header and the sidebar read the same config.
const fetchNavbarFaceCached = cache(
  async (
    faceId: string,
    twinId: string | undefined,
    withBreadcrumbs: boolean
  ): Promise<FaceNB001> => {
    const headers = await getAuthHeaders();
    const api = await apiFromRequest();

    const { data, error, response } = await api.GET(
      "/private/face/nb001/{faceId}/v1",
      {
        params: {
          header: headers,
          path: { faceId },
          query: {
            twinId,
            lazyRelation: false,
            // The menu and the breadcrumbs always come as full objects
            // (TWINS-981); only the twins behind the crumbs are optional.
            // DETAILED carries `twinClassId` next to `mainAlias`: PAGE twins
            // get the short route `/{alias}`.
            showFaceNB001MenuItem2TwinMode: "DETAILED",
            showFaceNB001BreadcrumbsItem2TwinMode: withBreadcrumbs
              ? "DETAILED"
              : "HIDE",
          },
        },
      }
    );

    // The server client has no error middleware: keep the API error code.
    if (error) {
      throw toApiError({ httpStatus: response.status, payload: error });
    }

    if (!data?.navbar) throw new Error("Navigation Face is not found!");

    return attachNavbarTargetUrls(
      data.navbar as FaceNB001,
      data.relatedObjects?.twinMap
    );
  }
);
