import { notFound } from "next/navigation";

import {
  FaceNB001,
  fetchTwinNavbarFace,
  resolveActiveMenuItemId,
} from "@/entities/face";
import { buildTwinUrl, getReadableTwinAlias } from "@/entities/twin/libs/url";
import { Twin_DETAILED, resolveTwinPage } from "@/entities/twin/server";
import { withRedirectOnUnauthorized } from "@/features/auth";
import {
  isNotFoundError,
  isPopulatedString,
  safe,
  shortenUUID,
} from "@/shared/libs";
import { StatusAlert } from "@/widgets/faces/components";
import { LayoutRenderer } from "@/widgets/faces/layouts";
import { TwinBreadcrumbHeader } from "@/widgets/headers";
import { PrivateLayoutProviders } from "@/widgets/layout";

import { TwinUrlNormalizer } from "./url-normalizer";

type Props = {
  /** Twin id or alias, as addressed by the URL. */
  twinRef: string;
};

/**
 * User-area twin page — the Routing flow for `/browse/{id|alias}` and the
 * short route `/{alias}`: resolve the twin, load its navbar once with the twin
 * (menu, breadcrumbs, active item), render the page face, and normalize the
 * URL to the twin's alias form when it has one.
 */
export async function TwinPageScreen({ twinRef }: Props) {
  const twinResult = await safe(
    withRedirectOnUnauthorized(() => resolveTwinPage(twinRef))
  );

  if (!twinResult.ok) {
    if (isNotFoundError(twinResult.error)) notFound();

    throw twinResult.error;
  }

  const { twin } = twinResult.data;
  const navbar = await loadTwinNavbar(twin);
  // Without a readable alias there is no better form: keep the URL as opened
  // (e.g. the menu slug `/all-tools` must not turn into `/browse/{uuid}`).
  const canonicalUrl = getReadableTwinAlias(twin)
    ? buildTwinUrl(twin)
    : undefined;

  return (
    <PrivateLayoutProviders
      navbar={navbar}
      activeMenuItemId={resolveActiveMenuItemId(navbar, twin.id)}
    >
      <>
        {canonicalUrl && <TwinUrlNormalizer url={canonicalUrl} />}
        <TwinBreadcrumbHeader
          items={navbar?.breadcrumbs ?? []}
          currentLabel={getCurrentTwinLabel(twin)}
          currentTwinId={twin.id}
        />
        {twin.pageFaceId ? (
          <LayoutRenderer pageFaceId={twin.pageFaceId} twinId={twin.id} />
        ) : (
          <StatusAlert
            variant="warn"
            title="Page not set up yet"
            message="We're working on it. Please check back soon!"
            className="mt-4"
          />
        )}
      </>
    </PrivateLayoutProviders>
  );
}

// Without a usable twin-level navbar the sidebar falls back to the domain one.
async function loadTwinNavbar(
  twin: Twin_DETAILED
): Promise<FaceNB001 | undefined> {
  if (!isPopulatedString(twin.navbarFaceId)) return undefined;

  const navbarFaceId = twin.navbarFaceId;
  const result = await safe(
    withRedirectOnUnauthorized(() => fetchTwinNavbarFace(navbarFaceId, twin.id))
  );

  if (!result.ok) {
    console.error("Failed to load twin navbar:", result.error);
    return undefined;
  }

  return result.data;
}

function getCurrentTwinLabel(twin: Twin_DETAILED): string {
  if (isPopulatedString(twin.name)) return twin.name;

  return getReadableTwinAlias(twin) ?? `ID: ${shortenUUID(twin.id)}`;
}
