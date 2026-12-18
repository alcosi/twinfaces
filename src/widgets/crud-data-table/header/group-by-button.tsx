import { ColumnDef } from "@tanstack/react-table";
import { Layers3 } from "lucide-react";

import { isNotFunction } from "@/shared/libs";
import { Label, RadioGroup, RadioGroupItem } from "@/shared/ui";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

import { getColumnKey } from "../helpers";

interface GroupByButtonProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  onGroupByChange: (groupBy?: string) => void;
}

export function GroupByButton<TData, TValue>({
  columns,
  onGroupByChange,
}: GroupByButtonProps<TData, TValue>) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="toolbar" title="Group by">
          <Layers3 />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="space-y-4">
        <RadioGroup className="space-y-4" onValueChange={onGroupByChange}>
          {columns.map((column) => {
            const key = getColumnKey(column);
            return (
              <div key={key} className="flex items-center space-x-2">
                <RadioGroupItem value={key} id={key} />
                <Label htmlFor={key}>
                  {isNotFunction(column.header) ? column.header : "N/A"}
                </Label>
              </div>
            );
          })}
        </RadioGroup>
      </PopoverContent>
    </Popover>
  );
}
