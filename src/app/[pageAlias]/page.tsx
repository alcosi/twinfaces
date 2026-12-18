import { notFound } from "next/navigation";

import { fetchSidebarFace, findMenuItemByKey } from "@/entities/face";
import { resolveTwinPage } from "@/entities/twin/server";
import { withRedirectOnUnauthorized } from "@/features/auth";
import { TwinPageScreen } from "@/screens/twin-page";
import { isNotFoundError, safe } from "@/shared/libs";

type Props = {
  params: Promise<{
    pageAlias: string;
  }>;
};

/**
 * Short route `/{alias}`: a first path segment that is not a reserved route
 * is a twin alias — normally of a PAGE twin; a twin of any other class is
 * moved to `/browse/{alias}` by the page's URL normalization.
 */
export default async function Page(props: Props) {
  const { pageAlias } = await props.params;

  // File requests (`/favicon.ico`, `/robots.txt`…) land here too: aliases
  // have no dots, so don't spend backend calls on them.
  if (pageAlias.includes(".")) notFound();

  const twinResult = await safe(
    withRedirectOnUnauthorized(() => resolveTwinPage(pageAlias))
  );

  if (!twinResult.ok && isNotFoundError(twinResult.error)) {
    return <TwinPageScreen twinRef={await resolveMenuSlug(pageAlias)} />;
  }

  // The twin is cached for this request: the screen does not load it again.
  return <TwinPageScreen twinRef={pageAlias} />;
}

// Until menu items carry `targetTwinAlias`, the menu links pages by the slug
// of their `key` (PAGE twins have no readable alias yet): the segment is
// resolved through the menu, and the page stays at this URL.
async function resolveMenuSlug(slug: string): Promise<string> {
  const navbarResult = await safe(
    withRedirectOnUnauthorized(() => fetchSidebarFace())
  );
  const item = navbarResult.ok
    ? findMenuItemByKey(navbarResult.data.userAreaMenuItems, slug)
    : undefined;

  // A disabled item is not selectable in the menu, so its page is not
  // reachable by a typed-in URL either.
  if (!item?.targetTwinId || item.disabled) notFound();

  return item.targetTwinId;
}
