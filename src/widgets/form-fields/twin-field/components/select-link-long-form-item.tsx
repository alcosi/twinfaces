"use client";

import { ComboboxFormItem, FormItemProps } from "@/components/form-fields";

import { useValidTwinsForLinkSelectAdapter as useByTwinIdAdapter } from "@/entities/twin";
import { useValidTwinsForLinkSelectAdapter as useByTwinClassIdAdapter } from "@/entities/twin-class";
import { Twin } from "@/entities/twin/server";
import { isPopulatedArray, isPopulatedString } from "@/shared/libs";

import { useKnownFieldObjects } from "../known-objects";
import { TwinFieldFormItemProps } from "../twin-field-item";

type Props = FormItemProps &
  Pick<TwinFieldFormItemProps, "twinClassId" | "twinId" | "actions"> & {
    linkId: string;
    multi: boolean;
    onChange?: (value: string) => void;
  };

export function TwinFieldSelectLinkLongFormItem({
  twinClassId,
  twinId,
  linkId,
  onChange,
  ...props
}: Props) {
  const adapter = twinId
    ? useByTwinIdAdapter({ twinId, linkId })
    : useByTwinClassIdAdapter({ twinClassId, linkId });
  const known = useKnownFieldObjects();

  // Multi-valued fields are stored as one comma-separated string of ids.
  const handleOnSelect = (selected?: unknown) => {
    const twins = selected as Twin[] | undefined;

    if (isPopulatedArray<Twin>(twins)) {
      onChange?.(
        twins
          .map((twin) => twin.id)
          .filter(isPopulatedString)
          .join(",")
      );
    }
  };

  return (
    <ComboboxFormItem
      {...props}
      getById={known.twin(adapter.getById)}
      getItems={adapter.getItems}
      getItemsPaginated={adapter.getItemsPaginated}
      renderItem={adapter.renderItem}
      onSelect={handleOnSelect}
    />
  );
}
