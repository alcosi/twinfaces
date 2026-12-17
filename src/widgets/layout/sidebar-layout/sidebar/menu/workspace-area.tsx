import {
  FaceNB001,
  FaceNB001MenuItem,
  findMenuItemAncestorIds,
} from "@/entities/face";
import { buildTwinBrowseUrl } from "@/entities/twin";
import { PERSONNEL_MENU_KEY, PlatformArea } from "@/shared/config";
import { cn, isEmptyArray, isPopulatedString, slugify } from "@/shared/libs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  SidebarGroupLabel,
  SidebarMenu,
  useSidebar,
} from "@/shared/ui";

import { CollapsedMenu } from "./collapsed-menu";
import { MenuItem } from "./menu-item";

type Props = {
  items: NonNullable<FaceNB001["userAreaMenuItems"]>;
  /** Menu item of the current twin page, highlighted and expanded to. */
  activeItemId?: string;
};

const MAX_NESTING_LEVEL = 3;

/**
 * A menu item opens its target twin as the short route. Until the backend
 * sends `targetTwinAlias`, the segment is the slug of `key` ("all tools" →
 * `/all-tools`), which the short route resolves through the menu. Without a
 * key the twin is opened by id.
 */
function buildMenuItemUrl(item: FaceNB001MenuItem): string | undefined {
  if (!item.targetTwinId) return undefined;
  if (item.key === PERSONNEL_MENU_KEY) {
    return `/${PlatformArea.workspace}/${PERSONNEL_MENU_KEY}`;
  }

  return isPopulatedString(item.key)
    ? `/${slugify(item.key)}`
    : buildTwinBrowseUrl(item.targetTwinId);
}

export function WorkspaceAreaSidebarMenu({ items, activeItemId }: Props) {
  const { open } = useSidebar();

  return (
    <SidebarMenu className={cn(!open && "p-2")}>
      {open ? (
        <AccordionMenu items={items} activeItemId={activeItemId} />
      ) : (
        <CollapsedMenu
          items={items}
          getItemProps={(item) => ({
            key: item.id ?? item.key ?? "",
            label: item.label ?? "N/A",
            url: buildMenuItemUrl(item),
            // Collapsed, only top-level icons show: mark the one that is or
            // contains the active item.
            isActive: isPopulatedString(activeItemId)
              ? item.id === activeItemId ||
                findMenuItemAncestorIds([item], activeItemId).length > 0
              : undefined,
            iconSource: item.icon,
            hidden: false,
            disabled: item.disabled,
            counter: item.counter,
          })}
        />
      )}
    </SidebarMenu>
  );
}

function AccordionMenu({ items, activeItemId }: Props) {
  // Open the groups leading to the active item (and the item itself when it
  // is a group), so the highlighted entry is visible on load.
  const expanded = activeItemId
    ? [...findMenuItemAncestorIds(items, activeItemId), activeItemId]
    : [];
  // With a resolved active item, highlight by it rather than by the URL.
  const isActive = (item: FaceNB001MenuItem) =>
    activeItemId ? item.id === activeItemId : undefined;

  const renderItems = (
    items: FaceNB001MenuItem[],
    level = 0,
    parentKey = "root"
  ) => {
    return items.map((item) => {
      const keyPath = `${parentKey}-${item.key}`;
      const accordionValue = item.id ?? keyPath;
      const url = buildMenuItemUrl(item);

      if (isEmptyArray(item.children)) {
        return (
          <MenuItem
            key={keyPath}
            label={item.label!}
            url={url}
            iconSource={item.icon ?? ""}
            disabled={item.disabled}
            counter={item.counter}
            isActive={isActive(item)}
            // Same text style as the group items, which get it from
            // SidebarGroupLabel + AccordionTrigger.
            className={cn(
              "text-sidebar-foreground/70 px-2 font-medium",
              `ml-${level * 2}`
            )}
          />
        );
      }

      return (
        <AccordionItem
          key={keyPath}
          value={accordionValue}
          disabled={item.disabled}
          className="border-b-0 px-0"
        >
          <AccordionTrigger
            className={cn(
              "py-0 text-sm hover:no-underline",
              `relative`,
              `ml-${level * 2}`
            )}
          >
            <SidebarGroupLabel className="w-full">
              <MenuItem
                label={item.label ?? "N/A"}
                url={url}
                iconSource={item.icon!}
                disabled={item.disabled}
                counter={item.counter}
                isActive={isActive(item)}
                // The accordion chevron is absolutely positioned over the
                // right edge; keep the counter badge clear of it.
                buttonClassName="pr-8"
              />
            </SidebarGroupLabel>
          </AccordionTrigger>

          {level + 1 < MAX_NESTING_LEVEL && (
            <AccordionContent
              className={cn("mt-1 py-1", `ml-${(level + 1) * 2}`)}
            >
              <div className="border-border ml-2 border-l">
                {renderItems(item.children!, level, keyPath)}
              </div>
            </AccordionContent>
          )}
        </AccordionItem>
      );
    });
  };

  return (
    <Accordion
      type="multiple"
      defaultValue={expanded}
      className="w-full space-y-1 p-0 pt-2"
    >
      {renderItems(items)}
    </Accordion>
  );
}
