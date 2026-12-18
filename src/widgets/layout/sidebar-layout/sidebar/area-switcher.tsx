import { Dispatch, SetStateAction } from "react";

import { PlatformArea } from "@/shared/config";
import {
  DashboardIcon,
  SettingsIcon,
  SlideView,
  TabsList,
  TabsTrigger,
  useSidebar,
} from "@/shared/ui";

type Props = {
  userLabel: string;
  adminLabel: string;
  area: keyof typeof PlatformArea;
  setArea: Dispatch<SetStateAction<keyof typeof PlatformArea>>;
};

export function SidebarAreaSwitcher({
  userLabel,
  adminLabel,
  area,
  setArea,
}: Props) {
  const { open } = useSidebar();

  function toggleArea() {
    setArea((prev) => (prev === "workspace" ? "core" : "workspace"));
  }

  return (
    <TabsList className="border-border bg-background h-11 w-full shrink-0 rounded-lg border p-1">
      {open ? (
        <>
          <TabsTrigger
            className="text-muted-foreground data-[state=active]:bg-brand-soft data-[state=active]:text-brand-500 h-9 flex-1 gap-1.5 rounded-md text-[13px] font-normal data-[state=active]:shadow-none [&_svg]:size-4"
            value={PlatformArea.workspace}
            onClick={() => setArea("workspace")}
          >
            <DashboardIcon />
            <span>{userLabel}</span>
          </TabsTrigger>
          <TabsTrigger
            className="text-muted-foreground data-[state=active]:bg-brand-soft data-[state=active]:text-brand-500 h-9 flex-1 gap-1.5 rounded-md text-[13px] font-normal data-[state=active]:shadow-none [&_svg]:size-4"
            value={PlatformArea.core}
            onClick={() => setArea("core")}
          >
            <SettingsIcon />
            <span>{adminLabel}</span>
          </TabsTrigger>
        </>
      ) : (
        <SlideView
          className="h-7 w-10"
          activeIndex={area === PlatformArea.workspace ? 0 : 1}
        >
          <TabsTrigger
            key={PlatformArea.workspace}
            value={area}
            onClick={toggleArea}
          >
            <DashboardIcon />
          </TabsTrigger>
          <TabsTrigger
            key={PlatformArea.core}
            value={area}
            onClick={toggleArea}
          >
            <SettingsIcon />
          </TabsTrigger>
        </SlideView>
      )}
    </TabsList>
  );
}
