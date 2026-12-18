import { ChevronDown } from "lucide-react";
import { ElementType } from "react";

import { cn } from "@/shared/libs";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";

export type ViewMode = "grid" | "list" | "chart";

export type ViewModeOption = {
  value: ViewMode;
  label: string;
  icon: ElementType;
};

interface ViewModeToggleProps {
  value: ViewMode;
  options: ViewModeOption[];
  onChange: (value: ViewMode) => void;
}

/** Dropdown switching between table, card and pie-chart views. */
export function ViewModeToggle({
  value,
  options,
  onChange,
}: ViewModeToggleProps) {
  const current = options.find((option) => option.value === value);
  const CurrentIcon = (current ?? options[0])?.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-10 w-[62px] gap-1 px-0 [&_svg]:shrink-0"
          title={current?.label ?? "View"}
        >
          {CurrentIcon && <CurrentIcon className="size-5" />}
          <ChevronDown className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {options.map((option) => {
          const Icon = option.icon;
          const active = option.value === value;
          return (
            <DropdownMenuItem
              key={option.value}
              onSelect={() => onChange(option.value)}
              className={cn("gap-2", active && "text-brand-500")}
            >
              <Icon className="size-4" />
              {option.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
