"use client";

import { ChevronDown, Globe, Pencil } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { DomainView_SHORT } from "@/entities/domain";
import { FaceNB001 } from "@/entities/face";
import { useAuthUser } from "@/features/auth";
import { CreateDomainButton } from "@/features/domain";
import { PlatformArea } from "@/shared/config";
import { isUndefined } from "@/shared/libs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  SlideView,
  Tabs,
  ThemeImage,
} from "@/shared/ui";

import { SidebarAreaSwitcher } from "./area-switcher";
import { CoreAreaSidebarMenu, WorkspaceAreaSidebarMenu } from "./menu";

type Props = {
  face?: FaceNB001;
  /** User-area menu item of the current twin page. */
  activeMenuItemId?: string;
  mode?: "user" | "admin";
  domainsList?: DomainView_SHORT[];
};

export function AppSidebar({
  face,
  activeMenuItemId,
  mode = "user",
  domainsList,
}: Props) {
  const { authUser, setAuthUser } = useAuthUser();
  const currentDomain = domainsList?.find((i) => i.id === authUser?.domainId);

  const router = useRouter();
  const pathname = usePathname();
  // `/core`, `/workspace` and `/browse` each have their own layout, so the
  // sidebar remounts on every cross-section navigation: the active area must
  // follow the URL, otherwise opening a user-area page lands on the admin tab.
  const initialArea: keyof typeof PlatformArea = pathname?.startsWith("/core")
    ? PlatformArea.core
    : PlatformArea.workspace;
  const [area, setArea] = useState<keyof typeof PlatformArea>(initialArea);

  function onDomainSwitch(domain: DomainView_SHORT) {
    if (authUser) {
      setAuthUser({
        authToken: authUser.authToken,
        domainId: domain.id,
        userId: authUser.userId,
      });
    }

    // Reload the page to apply changes (e.g., re-fetching data using the new domainId)
    // TODO: Replace reload with context/state management to avoid full page reloads.
    window.location.reload();
  }

  function renderSidebarContent() {
    if (isUndefined(face)) {
      return mode === "admin" && <CoreAreaSidebarMenu />;
    }

    if (mode === "admin") {
      return (
        <Tabs value={area} className="flex h-full flex-col gap-4">
          <section className="min-h-0 grow pb-2">
            {/* Slides are absolutely positioned inside a clipping box: each one
                scrolls on its own, or a long menu is cut off at the bottom. */}
            <SlideView
              activeIndex={area === PlatformArea.workspace ? 0 : 1}
              slideClassName="overflow-x-hidden overflow-y-auto"
            >
              <nav key={PlatformArea.workspace}>
                <WorkspaceAreaSidebarMenu
                  items={face.userAreaMenuItems ?? []}
                  activeItemId={activeMenuItemId}
                />
              </nav>
              <nav key={PlatformArea.core}>
                <CoreAreaSidebarMenu />
              </nav>
            </SlideView>
          </section>

          <SidebarAreaSwitcher
            userLabel={face.userAreaLabel ?? ""}
            adminLabel={face.adminAreaLabel ?? ""}
            area={area}
            setArea={setArea}
          />
        </Tabs>
      );
    }

    return (
      <WorkspaceAreaSidebarMenu
        items={face.userAreaMenuItems ?? []}
        activeItemId={activeMenuItemId}
      />
    );
  }

  return (
    <nav className="relative">
      {/* z-40: the collapse button straddles the sticky page header (z-30). */}
      <Sidebar collapsible="icon" className="z-40">
        {/* Straddles the sidebar's right border just below the header rule. */}
        <SidebarTrigger className="border-border bg-brand-soft text-muted-foreground hover:bg-brand-soft hover:text-brand-500 absolute top-[52px] -right-4 z-20 size-8 rounded-[13px] border [&_svg]:size-[15px]" />

        <SidebarHeader className="border-sidebar-border h-(--header-height) justify-center border-b p-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton className="h-11 gap-3 px-1 group-data-[collapsible=icon]:p-1! hover:bg-transparent data-[state=open]:hover:bg-transparent">
                    <span className="border-border bg-background flex size-9 shrink-0 items-center justify-center rounded-lg border">
                      {currentDomain?.iconLight && currentDomain?.iconDark ? (
                        <ThemeImage
                          className="h-5 w-5 rounded-full"
                          lightSrc={currentDomain?.iconLight}
                          darkSrc={currentDomain?.iconDark}
                          width={56}
                          height={56}
                          alt="Domain logo icon"
                        />
                      ) : (
                        <Globe className="text-logo h-5 w-5" />
                      )}
                    </span>
                    <span className="text-muted-foreground truncate text-sm font-medium group-data-[collapsible=icon]:hidden">
                      {currentDomain?.name ?? "Select Domain"}
                    </span>
                    <ChevronDown className="text-muted-foreground ml-auto size-4! group-data-[collapsible=icon]:hidden" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-(--radix-popper-anchor-width)">
                  <>
                    {domainsList?.map((domain) => (
                      <div
                        key={domain.id}
                        className="relative flex items-center gap-x-2"
                      >
                        <DropdownMenuItem
                          disabled={domain.id === currentDomain?.id}
                          onClick={() => onDomainSwitch(domain)}
                          className="flex-1 gap-x-2"
                        >
                          {domain.iconLight && domain.iconDark ? (
                            <ThemeImage
                              className="h-4 w-4 rounded-full"
                              lightSrc={domain.iconLight}
                              darkSrc={domain.iconDark}
                              width={56}
                              height={56}
                              alt="Domain logo icon"
                            />
                          ) : (
                            <Globe className="h-4 w-4" />
                          )}
                          <span>{domain.name ?? domain.key}</span>
                        </DropdownMenuItem>

                        {domain.id === currentDomain?.id && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/core/domains/${domain.id}`);
                            }}
                            className="hover:text-foreground text-muted-foreground pr-2 transition-colors"
                            aria-label="Edit domain"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    <DropdownMenuSeparator />
                    <CreateDomainButton />
                  </>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent className="px-4 pt-4 pb-4 group-data-[collapsible=icon]:px-3">
          {renderSidebarContent()}
        </SidebarContent>
      </Sidebar>
    </nav>
  );
}
