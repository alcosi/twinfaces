import { Plus } from "lucide-react";
import { ReactNode } from "react";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";

/**
 * One of several things the table's create can make (e.g. one of WT001's
 * create forms). Picked before the sheet opens; the sheet starts from its
 * values.
 */
export type CreateVariant = {
  key: string;
  label: string;
  icon?: ReactNode;
  /** Form values the sheet opens with, over the form's defaults. */
  values?: Record<string, unknown>;
  /** Offered by "+" on a group row too. Default: yes. */
  inGroups?: boolean;
};

/**
 * "+" of the table, or of a group row. With several variants it opens a menu
 * to pick one first; with one or none it creates straight away.
 */
export function CreateButton({
  variants,
  onCreate,
  trigger,
}: {
  variants?: CreateVariant[];
  onCreate: (variant?: CreateVariant) => void;
  /** The button; `onClick` is wired here for the single-variant case. */
  trigger: (props: { onClick?: () => void }) => ReactNode;
}) {
  if (!variants || variants.length < 2) {
    return <>{trigger({ onClick: () => onCreate(variants?.[0]) })}</>;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger({})}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {variants.map((variant) => (
          <DropdownMenuItem
            key={variant.key}
            onSelect={() => onCreate(variant)}
          >
            {variant.icon}
            {variant.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The toolbar's "+": the primary button of the table header. */
export function ToolbarCreateButton({
  variants,
  onCreate,
}: {
  variants?: CreateVariant[];
  onCreate: (variant?: CreateVariant) => void;
}) {
  return (
    <CreateButton
      variants={variants}
      onCreate={onCreate}
      trigger={({ onClick }) => (
        <Button
          variant="default"
          size="toolbar"
          title="Create"
          onClick={onClick}
        >
          <Plus />
        </Button>
      )}
    />
  );
}
