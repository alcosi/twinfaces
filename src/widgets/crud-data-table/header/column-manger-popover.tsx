import { DndContext, DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, LibraryBig, Pin } from "lucide-react";

import { cn } from "@/shared/libs";
import { Label } from "@/shared/ui";
import { Button } from "@/shared/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverFooter,
  PopoverTrigger,
} from "@/shared/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

/**
 * A column's place in the table: off, shown, or shown and stuck to the left
 * edge. Whatever the table starts with is a preset the user may change.
 */
export type ColumnState = "hidden" | "visible" | "pinned";

interface Column {
  id: string;
  name: string;
  state: ColumnState;
}

interface Props {
  columns: Column[];
  sortKeys: string[];
  onStateChange: (columnKey: string, state: ColumnState) => void;
  onSortChange: (columns: string[]) => void;
  onReset?: () => void;
}

export function ColumnManagerPopover({
  columns,
  onStateChange,
  onSortChange,
  onReset,
}: Props) {
  function resetColumns() {
    onReset?.();
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = columns.findIndex((column) => column.id === active.id);
      const newIndex = columns.findIndex((column) => column.id === over?.id);

      const newColumns = [...columns];
      newColumns.splice(oldIndex, 1);
      newColumns.splice(newIndex, 0, columns[oldIndex]!);

      onSortChange(newColumns.map((column) => column.id));
    }
  }

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="iconS6"
              aria-label="Configure columns"
              onClick={(event) => event.stopPropagation()}
            >
              <LibraryBig className="text-brand-500 h-4 w-4" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>Configure columns</TooltipContent>
      </Tooltip>

      <PopoverContent
        align="end"
        className="p-0"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="max-h-[60vh] overflow-y-auto px-2 pt-2">
          <DndContext onDragEnd={handleDragEnd}>
            <SortableContext
              items={columns}
              strategy={verticalListSortingStrategy}
            >
              {columns.map((column) => {
                return (
                  <DraggableColumn
                    key={column.id}
                    column={column}
                    onChange={(state) => onStateChange(column.id, state)}
                  />
                );
              })}
            </SortableContext>
          </DndContext>
        </div>

        <PopoverFooter>
          <Button onClick={() => resetColumns()} type="reset" variant="outline">
            Reset
          </Button>
        </PopoverFooter>
      </PopoverContent>
    </Popover>
  );
}

function DraggableColumn({
  column,
  onChange,
}: {
  column: Column;
  onChange: (state: ColumnState) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({
      id: column.id,
    });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="hover:bg-muted flex flex-row items-center gap-2 rounded-lg px-2 py-1.5 transition-colors"
    >
      <Label className="text-foreground/70 grow cursor-default text-sm">
        {column.name}
      </Label>

      <ColumnStateToggle
        name={column.name}
        state={column.state}
        onChange={onChange}
      />

      <div
        {...listeners}
        {...attributes}
        className="text-muted-foreground cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </div>
    </div>
  );
}

/** Each click moves on: hidden → shown → pinned → hidden. */
const NEXT_STATE: Record<ColumnState, ColumnState> = {
  hidden: "visible",
  visible: "pinned",
  pinned: "hidden",
};

const STATE_LABEL: Record<ColumnState, string> = {
  hidden: "Hidden",
  visible: "Shown",
  pinned: "Pinned to the left",
};

/**
 * A checkbox with a third state: a click shows the column, the next pins it,
 * the next hides it again.
 */
function ColumnStateToggle({
  name,
  state,
  onChange,
}: {
  name: string;
  state: ColumnState;
  onChange: (state: ColumnState) => void;
}) {
  const next = NEXT_STATE[state];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`${name}: ${STATE_LABEL[state]}. Click to make it ${STATE_LABEL[next].toLowerCase()}.`}
          data-state={state}
          onClick={() => onChange(next)}
          className={cn(
            "border-input bg-background ring-offset-background focus-visible:ring-ring flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden",
            state !== "hidden" &&
              "border-link-enabled bg-link-enabled text-white"
          )}
        >
          {state === "visible" && (
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          )}
          {state === "pinned" && (
            <Pin className="h-3 w-3 fill-current" strokeWidth={2.5} />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="left">
        {STATE_LABEL[state]} · click: {STATE_LABEL[next].toLowerCase()}
      </TooltipContent>
    </Tooltip>
  );
}
