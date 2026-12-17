import React from "react";
import { Toaster } from "sonner";

import { FaceNB001 } from "@/entities/face";
import { PrivateApiContextProvider } from "@/features/api";
import { QuickViewProvider } from "@/features/quick-view-overlay";
import { TooltipProvider } from "@/shared/ui";

import { SidebarLayout } from "../sidebar-layout";

type Props = {
  children: React.ReactNode;
  /** Twin-level navbar of a twin page; omitted → the domain default navbar. */
  navbar?: FaceNB001;
  activeMenuItemId?: string;
};

export function PrivateLayoutProviders({
  children,
  navbar,
  activeMenuItemId,
}: Props) {
  return (
    <PrivateApiContextProvider>
      <QuickViewProvider>
        <TooltipProvider delayDuration={700} skipDelayDuration={0}>
          <SidebarLayout navbar={navbar} activeMenuItemId={activeMenuItemId}>
            {children}
          </SidebarLayout>
          <Toaster />
        </TooltipProvider>
      </QuickViewProvider>
    </PrivateApiContextProvider>
  );
}
