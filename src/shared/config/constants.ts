export const PlatformArea = {
  workspace: "workspace",
  core: "core",
  browse: "browse",
} as const;

/**
 * Menu key of the Personnel screen: domain users, not a twin page, so it stays
 * at `/workspace/personnel` until the backend models it as a PAGE twin.
 */
export const PERSONNEL_MENU_KEY = "personnel";

/**
 * The backend scopes data by area for the same token: with `AdminArea: true`
 * an admin sees everything, without it — only their business account.
 * The `/api/proxy` route sets it for every request made from the admin area.
 */
export const ADMIN_AREA_HEADER = "AdminArea";

/**
 * Internal header: the area of the page a request belongs to. `src/proxy.ts`
 * stamps it on page requests, the server API client forwards it to
 * `/api/proxy` (server-side calls carry no `Referer`).
 */
export const PLATFORM_AREA_HEADER = "x-platform-area";

/** Admin area = `/core` and everything under it. */
export function isAdminAreaPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;

  const prefix = `/${PlatformArea.core}`;

  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}
