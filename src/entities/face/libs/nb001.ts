import { isPopulatedString, slugify } from "@/shared/libs";

import { FaceNB001, FaceNB001MenuItem } from "../api/types";

function findMenuItem(
  items: FaceNB001MenuItem[] | undefined,
  predicate: (item: FaceNB001MenuItem) => boolean
): FaceNB001MenuItem | undefined {
  for (const item of items ?? []) {
    if (predicate(item)) return item;

    const nested = findMenuItem(item.children, predicate);
    if (nested) return nested;
  }

  return undefined;
}

/**
 * The menu item to highlight for the current twin (Routing, step 4):
 * `activeMenuItemId` resolved by the backend; otherwise the item whose
 * `targetTwinId` is the current twin or, failing that, one of its breadcrumb
 * twins — the closest one first. No match → nothing is highlighted.
 */
export function resolveActiveMenuItemId(
  navbar: FaceNB001 | undefined,
  currentTwinId: string | undefined
): string | undefined {
  if (!navbar) return undefined;
  if (isPopulatedString(navbar.activeMenuItemId)) {
    return navbar.activeMenuItemId;
  }

  const breadcrumbTwinIds = (navbar.breadcrumbs ?? [])
    .map((crumb) => crumb.targetTwinId)
    .filter(isPopulatedString)
    .reverse();
  const candidates = [currentTwinId, ...breadcrumbTwinIds].filter(
    isPopulatedString
  );

  for (const twinId of candidates) {
    const item = findMenuItem(
      navbar.userAreaMenuItems,
      (i) => i.targetTwinId === twinId
    );

    if (item?.id) return item.id;
  }

  return undefined;
}

/** Ids of the items enclosing `itemId`, root first; empty when not found. */
export function findMenuItemAncestorIds(
  items: FaceNB001MenuItem[] | undefined,
  itemId: string | undefined
): string[] {
  if (!itemId) return [];

  for (const item of items ?? []) {
    if (item.id === itemId) return [];

    const path = findMenuItemAncestorIds(item.children, itemId);
    const isInSubtree =
      path.length > 0 || item.children?.some((c) => c.id === itemId);

    if (isInSubtree && item.id) return [item.id, ...path];
  }

  return [];
}

/**
 * Menu item addressed by `key` — raw or in the legacy `/workspace/{slug}` form —
 * nested items included.
 */
export function findMenuItemByKey(
  items: FaceNB001MenuItem[] | undefined,
  key: string
): FaceNB001MenuItem | undefined {
  return findMenuItem(
    items,
    (item) => item.key === key || slugify(item.key) === key
  );
}
