"use client";

import { Tab, TabsLayout } from "@/widgets/layout";

import { SystemCacheView, SystemInfoView, SystemMemoryView } from "./views";

const TABS: Tab[] = [
  { key: "info", label: "Info", content: <SystemInfoView /> },
  { key: "cache", label: "Cache", content: <SystemCacheView /> },
  { key: "memory", label: "Memory", content: <SystemMemoryView /> },
];

export function SystemScreen() {
  return (
    <TabsLayout
      tabs={TABS.map((tab) => ({
        ...tab,
        content: <div className="py-4">{tab.content}</div>,
      }))}
    />
  );
}
