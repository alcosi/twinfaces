import { Suspense } from "react";

import { FacePG002, fetchPG002Face } from "@/entities/face";
import { withRedirectOnUnauthorized } from "@/features/auth";
import { TabSkeleton } from "@/features/ui/skeletons";
import {
  isNumber,
  isPopulatedArray,
  isPopulatedString,
  isUndefined,
  safe,
} from "@/shared/libs";

import { Tab, TabsLayout } from "../../../layout";
import { StatusAlert, WidgetsContainer } from "../../components";
import { Widget } from "../../widgets/types";
import { PGFaceProps } from "../types";

export async function PG002({ pageFaceId, twinId }: PGFaceProps) {
  // twinId is a required query param for face component endpoints (TWINS-943);
  // general pages take it from the navbar menu item's targetTwinId.
  if (isUndefined(twinId)) {
    return (
      <StatusAlert
        variant="warn"
        title="Missing twinId"
        message="This page is not linked to a twin. Check the targetTwinId of the navbar menu item."
      />
    );
  }

  const pageResult = await safe(
    withRedirectOnUnauthorized(() => fetchPG002Face(pageFaceId, twinId))
  );

  if (!pageResult.ok) {
    return (
      <StatusAlert
        variant="error"
        message="Failed to load PG002 layout. Try again later"
      />
    );
  }

  const page = pageResult.data;
  const tabsItems = toTabs(page.tabs, twinId, false);
  const hasTabs = isPopulatedArray(tabsItems);

  return (
    <>
      {/* Page-level widgets (TWINS-981) sit above the tabs, whichever is
          open. The tabs carry the admin button; without tabs, these do. */}
      {isPopulatedArray<Widget>(page.widgets) && (
        <WidgetsContainer
          faceId={pageFaceId}
          widgets={page.widgets}
          twinId={twinId}
          showAdminButton={!hasTabs}
        />
      )}
      {hasTabs && (
        <Suspense fallback={<TabSkeleton />}>
          <TabsLayout tabs={tabsItems} />
        </Suspense>
      )}
    </>
  );
}

type FacePG002Tab = NonNullable<FacePG002["tabs"]>[number];

/**
 * A tab level, by `order`. A tab shows its own widgets first and then its
 * child tabs (the tree has no cycles — the backend guarantees it), each level
 * with its own tab bar.
 */
function toTabs(
  tabs: FacePG002Tab[] | undefined,
  twinId: string,
  nested: boolean
): Tab[] {
  return [...(tabs ?? [])].sort(byOrder).map((tab) => {
    const children = toTabs(tab.children, twinId, true);
    // An untranslated title arrives as "", not null: treat it as missing, or
    // every such tab would share the key "".
    const title = isPopulatedString(tab.title) ? tab.title : undefined;

    return {
      // Top-level keys are the URL hash, so they stay readable (and keep the
      // links that are already out there working); a nested key only has to
      // be unique within its bar.
      key: nested ? tab.id! : normalizeTabKey(title ?? tab.id!),
      label: title ?? "N/A",
      // Not sent when there is nothing to count.
      counter: tab.counter,
      content: (
        <>
          {isPopulatedArray<Widget>(tab.widgets) && (
            <WidgetsContainer
              faceId={tab.id!}
              widgets={tab.widgets}
              twinId={twinId}
              className={tab.styleClasses}
            />
          )}
          {isPopulatedArray(children) && <TabsLayout tabs={children} nested />}
        </>
      ),
    };
  });
}

function byOrder(a: FacePG002Tab, b: FacePG002Tab) {
  const aOrder = isNumber(a.order) ? a.order : Infinity;
  const bOrder = isNumber(b.order) ? b.order : Infinity;
  return aOrder - bOrder;
}

function normalizeTabKey(title: string) {
  return title.toLowerCase().replace(/\s+/g, "_");
}
