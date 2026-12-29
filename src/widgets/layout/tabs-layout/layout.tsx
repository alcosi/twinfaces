"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@radix-ui/react-tabs";
import { ReactNode, useEffect, useState } from "react";

import { cn, isNumber, isPopulatedString } from "@/shared/libs";

export type Tab = {
  key: string;
  label: string;
  content: ReactNode;
  /** Badge next to the label; no badge when absent. */
  counter?: number;
  /** The face config's tab id, marked on the tab (data-face-tab-id). */
  faceTabId?: string;
};

type Props = {
  tabs: Tab[];
  rightSlot?: ReactNode;
  /**
   * Tabs inside a tab's content. The URL hash belongs to the page's top tab
   * bar, so these keep their own state, and their bar does not stick under
   * the header over the one above.
   */
  nested?: boolean;
};

export function TabsLayout({ tabs, rightSlot, nested = false }: Props) {
  const hashKey = nested ? "" : getHashKey();
  const defaultActiveTab =
    isPopulatedString(hashKey) && tabs.some((tab) => tab.key === hashKey)
      ? hashKey
      : tabs[0]?.key;

  const [activeTab, setActiveTab] = useState(defaultActiveTab);

  useEffect(() => {
    if (nested) return;
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [tabs, nested]);

  function handleHashChange() {
    const hashKey = getHashKey();

    if (tabs.find((tab) => tab.key === hashKey)) {
      setActiveTab(hashKey);
    } else {
      setActiveTab(defaultActiveTab);
    }
  }

  function handleOnValueChange(value: string) {
    setActiveTab(value);
  }

  return (
    <Tabs value={activeTab} onValueChange={handleOnValueChange}>
      {/* Targets for the `#tab` URL hash. Without them the browser/router
          scroll the tab content itself into view, which slides its top under
          the sticky header and tab bar. Anchoring to the top of the tab bar
          (offset by the header) keeps the page where it starts. */}
      {!nested &&
        tabs.map((tab) => (
          <span
            key={tab.key}
            id={tab.key}
            aria-hidden
            className="block scroll-mt-[var(--header-height)]"
          />
        ))}
      <nav
        className={cn(
          "border-border bg-background flex w-full border-b",
          !nested && "sticky top-[var(--header-height)] z-20"
        )}
      >
        <div className="min-w-0 flex-1 overflow-x-auto">
          <TabsList className="flex min-w-max items-center gap-1 p-2">
            {tabs.map((tab) =>
              nested ? (
                <TabsTrigger
                  key={tab.key}
                  value={tab.key}
                  data-face-tab-id={tab.faceTabId}
                  className={TRIGGER_CLASS_NAME}
                >
                  <TabLabel tab={tab} />
                </TabsTrigger>
              ) : (
                // A plain anchor, not next/link: switching a tab is a hash change
                // only. Through the router it became a navigation — and on a
                // twin page whose URL was swapped to its alias by
                // TwinUrlNormalizer, a server round-trip resolving that alias.
                <a href={`#${tab.key}`} key={tab.key}>
                  <TabsTrigger
                    value={tab.key}
                    data-face-tab-id={tab.faceTabId}
                    className={TRIGGER_CLASS_NAME}
                  >
                    <TabLabel tab={tab} />
                  </TabsTrigger>
                </a>
              )
            )}
          </TabsList>
        </div>
        {rightSlot ? (
          <div className="bg-background shrink-0 py-2 pr-0 pl-3">
            {rightSlot}
          </div>
        ) : null}
      </nav>
      {tabs.map((tab) => (
        <TabsContent key={tab.key} value={tab.key}>
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}

/**
 * The tab key in the URL hash. The browser keeps the hash percent-encoded, so
 * a key in another script ("зависимости_задачи" from a localized title) reads
 * back as "%D0%B7…" and has to be decoded to match its tab.
 */
function getHashKey(): string {
  const raw = window.location.hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    // A malformed escape: compare it as it is.
    return raw;
  }
}

const TRIGGER_CLASS_NAME = cn(
  "text-muted-foreground inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-200",
  "hover:bg-muted hover:text-foreground",
  "data-[state=active]:bg-brand-500/10 data-[state=active]:text-brand-600"
);

function TabLabel({ tab }: { tab: Tab }) {
  return (
    <>
      {tab.label}
      {isNumber(tab.counter) && (
        <span
          aria-label={`${tab.counter} items`}
          className="bg-brand-500 rounded-full px-1.5 py-0.5 text-xs leading-none font-semibold text-white tabular-nums"
        >
          {tab.counter > 99 ? "99+" : tab.counter}
        </span>
      )}
    </>
  );
}
