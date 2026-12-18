import { PropsWithChildren } from "react";

import { fetchDomainsList, hydrateDomainView } from "@/entities/domain";
import {
  FaceNB001,
  FaceNB001MenuItem,
  fetchSidebarFace,
  getAuthHeaders,
} from "@/entities/face";
import { KEY_TO_ID_PERMISSION_MAP } from "@/entities/permission/server";
import { CurrentUserProvider } from "@/entities/user/libs/context";
import {
  getAuthPermissionSnapshot,
  getAuthenticatedUser,
  isAuthUserGranted,
} from "@/entities/user/server";
import { withRedirectOnUnauthorized } from "@/features/auth";
import { PermissionsAccessProvider, safe } from "@/shared/libs";
import { RenderOnClient, SidebarProvider } from "@/shared/ui";

import { SidebarLayoutContent } from "./content";
import { AppSidebar } from "./sidebar";

type Props = PropsWithChildren<{
  /** Navbar a twin page already loaded with its twin; the domain default otherwise. */
  navbar?: FaceNB001;
  /** User-area menu item to highlight (resolved by the twin page). */
  activeMenuItemId?: string;
}>;

async function filterAccessibleMenuItems(
  items: FaceNB001MenuItem[],
  grantedPermissionIds: Set<string>
): Promise<FaceNB001MenuItem[]> {
  const result: FaceNB001MenuItem[] = [];

  for (const item of items) {
    const { guardedByPermissionId, children } = item;
    const hasAccess = guardedByPermissionId
      ? grantedPermissionIds.has(guardedByPermissionId)
      : true;

    if (!hasAccess) continue;

    const filteredChildren = children
      ? await filterAccessibleMenuItems(children, grantedPermissionIds)
      : [];

    result.push({ ...item, children: filteredChildren });
  }

  return result.sort(byMenuOrder);
}

// NB001 siblings are sorted by `order` (smaller first), then by `key`, the same
// way the backend sorts them. Items without an order go after the ordered ones.
function byMenuOrder(a: FaceNB001MenuItem, b: FaceNB001MenuItem): number {
  return (
    (a.order ?? Number.MAX_SAFE_INTEGER) -
      (b.order ?? Number.MAX_SAFE_INTEGER) ||
    (a.key ?? "").localeCompare(b.key ?? "")
  );
}

export async function SidebarLayout({
  children,
  navbar,
  activeMenuItemId,
}: Props) {
  //? NOTE Auth cookies may be missing (e.g. after session expiry) — the
  // wrapped helpers turn that into a redirect to the login flow instead of
  // crashing the whole layout with a 500.
  const { DomainId, AuthToken } =
    await withRedirectOnUnauthorized(getAuthHeaders)();
  const permissionSnapshot = await withRedirectOnUnauthorized(
    getAuthPermissionSnapshot
  )();

  const result = await safe(withRedirectOnUnauthorized(fetchDomainsList));
  const domains = result.ok ? result.data.domains : [];

  const isAdmin = await isAuthUserGranted({
    permission: KEY_TO_ID_PERMISSION_MAP.DOMAIN_MANAGE,
  });

  let sidebarFace: FaceNB001 | undefined = navbar;

  if (!sidebarFace) {
    const faceResult = await safe(withRedirectOnUnauthorized(fetchSidebarFace));
    sidebarFace = faceResult.ok ? faceResult.data : undefined;
  }

  if (sidebarFace?.userAreaMenuItems) {
    sidebarFace = {
      ...sidebarFace,
      userAreaMenuItems: await filterAccessibleMenuItems(
        sidebarFace.userAreaMenuItems,
        permissionSnapshot.ids
      ),
    };
  }

  const authUser = await getAuthenticatedUser({
    domainId: DomainId,
    authToken: AuthToken,
  });

  return (
    <SidebarProvider>
      <PermissionsAccessProvider permissionKeys={[...permissionSnapshot.keys]}>
        <CurrentUserProvider user={authUser}>
          <RenderOnClient>
            <AppSidebar
              face={sidebarFace}
              activeMenuItemId={activeMenuItemId}
              mode={isAdmin ? "admin" : undefined}
              domainsList={domains?.map((dto) => hydrateDomainView(dto)) ?? []}
            />
            <div className="w-full">
              <SidebarLayoutContent>{children}</SidebarLayoutContent>
            </div>
          </RenderOnClient>
        </CurrentUserProvider>
      </PermissionsAccessProvider>
    </SidebarProvider>
  );
}
