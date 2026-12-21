import { PlatformArea } from "@/shared/config";
import { REGEX_PATTERNS, isPopulatedString } from "@/shared/libs";

/**
 * System twin class of user-area landing pages. Only twins of this class are
 * addressed by the short route `/{alias}`.
 */
export const TWIN_CLASS_PAGE_ID = "00000000-0000-0000-0001-000000000005";

type TwinUrlSource = {
  id?: string;
  twinClassId?: string;
  /** Alias the backend builds URLs from; sent in every twin DTO, SHORT too. */
  mainAlias?: string;
};

/** `/browse/{x}` and `/core/twins/{x}` address a twin by id when `x` is a UUID, otherwise by alias. */
export function isTwinIdRef(ref: string): boolean {
  return REGEX_PATTERNS.UUID.test(ref.toLowerCase());
}

export function isPageTwin(twin: Pick<TwinUrlSource, "twinClassId">): boolean {
  return twin.twinClassId === TWIN_CLASS_PAGE_ID;
}

export function getReadableTwinAlias(
  twin: Pick<TwinUrlSource, "mainAlias">
): string | undefined {
  return isPopulatedString(twin.mainAlias) ? twin.mainAlias : undefined;
}

/** User-area URL of a twin known only by id. */
export function buildTwinBrowseUrl(twinId: string): string {
  return `/${PlatformArea.browse}/${encodeURIComponent(twinId)}`;
}

/**
 * Canonical user-area URL of a loaded twin (Routing rules):
 * PAGE twin with an alias → short route `/{alias}`; other twin with an alias →
 * `/browse/{alias}`; no alias → `/browse/{id}`.
 */
export function buildTwinUrl(twin: TwinUrlSource): string | undefined {
  const alias = getReadableTwinAlias(twin);

  if (alias) {
    return isPageTwin(twin)
      ? `/${encodeURIComponent(alias)}`
      : buildTwinBrowseUrl(alias);
  }

  return twin.id ? buildTwinBrowseUrl(twin.id) : undefined;
}
