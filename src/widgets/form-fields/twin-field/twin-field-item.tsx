"use client";

import React, { ChangeEvent } from "react";

import {
  AttachmentImageFormItem,
  CheckboxFormItem,
  ColorPickerFormItem,
  ComboboxFormItem,
  FormItemProps,
  SecretTextFormItem,
  SwitchFormItem,
  TextFormItem,
} from "@/components/form-fields";

import {
  DataListOptionV1,
  useDatalistOptionSelectAdapter,
} from "@/entities/datalist-option";
import { useTwinSelectAdapter } from "@/entities/twin";
import { Twin } from "@/entities/twin/server";
import { TwinFieldType, TwinFieldUI } from "@/entities/twinField";
import { DomainUser_DETAILED, useUserSelectAdapter } from "@/entities/user";
import {
  isPopulatedArray,
  isPopulatedString,
  mapPatternToInputType,
} from "@/shared/libs";

import {
  TwinFieldSelectLinkLongFormItem,
  TwinFieldTextFormItem,
} from "./components";
import { useKnownFieldObjects } from "./known-objects";

export type TwinFieldFormItemProps = {
  descriptor?: TwinFieldUI["descriptor"];
  /**
   * Buttons next to a twin picker (e.g. the "+" that creates the twin to
   * pick); other inputs ignore them.
   */
  actions?: React.ReactNode;
} & (
  | { twinClassId: string; twinId?: never }
  | { twinId: string; twinClassId?: never }
);

type Props = FormItemProps &
  TwinFieldFormItemProps & {
    fieldValue: string;
    onChange?: (value: string) => void;
  };

export function TwinFieldFormItem({
  twinId,
  twinClassId,
  descriptor,
  onChange,
  actions,
  ...props
}: Props) {
  const twinAdapter = useTwinSelectAdapter();
  const optionAdapter = useDatalistOptionSelectAdapter();
  const known = useKnownFieldObjects();
  const userAdapter = useUserSelectAdapter();

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    return onChange?.(event.target.value);
  }

  function handleOnDateChange(
    event: ChangeEvent<HTMLInputElement>,
    pattern?: string
  ) {
    const raw = event.target.value;
    // Cleared input: an empty value, not "Invalid Date".
    if (!raw) return onChange?.("");

    // A bare "yyyy-MM-dd" parses as UTC midnight, which is the previous day
    // west of Greenwich; read it as local midnight instead.
    const date = new Date(
      /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00` : raw
    );
    return onChange?.(formatDate(date, pattern));
  }

  // Multi-valued fields are stored as one comma-separated string of ids.
  function joinIds(ids: (string | undefined)[]) {
    return ids.filter(isPopulatedString).join(",");
  }

  function handleOnTwinSelect(twins?: Twin[]) {
    if (isPopulatedArray<Twin>(twins)) {
      return onChange?.(joinIds(twins.map((twin) => twin.id)));
    }
  }

  function handleOnDataListSelect(datalistOptions?: DataListOptionV1[]) {
    if (isPopulatedArray<DataListOptionV1>(datalistOptions)) {
      return onChange?.(joinIds(datalistOptions.map((option) => option.id)));
    }
  }

  function handleOnUserSelect(users?: DomainUser_DETAILED[]) {
    if (isPopulatedArray<DomainUser_DETAILED>(users)) {
      return onChange?.(joinIds(users.map((user) => user.userId)));
    }
  }

  function renderByType() {
    switch (descriptor?.fieldType) {
      case TwinFieldType.secretV1:
        return (
          <SecretTextFormItem
            {...props}
            type="password"
            onChange={handleInputChange}
          />
        );
      case TwinFieldType.textV1:
        return (
          <TwinFieldTextFormItem
            descriptor={descriptor}
            onChange={onChange}
            {...props}
          />
        );
      case TwinFieldType.urlV1:
        return (
          <TextFormItem type="url" onChange={handleInputChange} {...props} />
        );
      case TwinFieldType.numericFieldV1:
        return (
          <TextFormItem type="number" onChange={handleInputChange} {...props} />
        );
      case TwinFieldType.colorHexV1:
        return <ColorPickerFormItem onChange={onChange} {...props} />;
      case TwinFieldType.dateScrollV1: {
        const type = mapPatternToInputType(descriptor.pattern!);
        return (
          <TextFormItem
            {...props}
            onChange={(event) => handleOnDateChange(event, descriptor.pattern)}
            type={type}
          />
        );
      }
      case TwinFieldType.immutableV1:
        return <TextFormItem disabled {...props} />;
      case TwinFieldType.selectLinkV1:
      case TwinFieldType.selectSharedInHeadV1:
        return (
          <ComboboxFormItem
            getById={known.twin(twinAdapter.getById)}
            getItems={(search) => twinAdapter.getItems(search)}
            getItemsPaginated={twinAdapter.getItemsPaginated}
            renderItem={twinAdapter.renderItem}
            onSelect={handleOnTwinSelect}
            multi={descriptor.multiple}
            actions={actions}
            {...props}
          />
        );
      case TwinFieldType.selectLinkLongV1:
        return (
          <TwinFieldSelectLinkLongFormItem
            linkId={descriptor.linkId!}
            multi={Boolean(descriptor.multiple)}
            twinId={twinId}
            twinClassId={twinClassId}
            onChange={onChange}
            actions={actions}
            {...props}
          />
        );
      case TwinFieldType.selectListV1:
        return (
          <ComboboxFormItem
            getById={known.option(optionAdapter.getById)}
            getItems={(search) =>
              optionAdapter.getItems(search, {
                idList: descriptor.optionIdList ?? [],
              })
            }
            getItemsPaginated={(search, pagination) =>
              optionAdapter.getItemsPaginated!(search, pagination, {
                idList: descriptor.optionIdList ?? [],
              })
            }
            renderItem={optionAdapter.renderItem}
            onSelect={handleOnDataListSelect}
            multi={descriptor.multiple}
            {...props}
          />
        );
      case TwinFieldType.selectLongV1:
        return (
          <ComboboxFormItem
            getById={known.option(optionAdapter.getById)}
            getItems={(search) =>
              optionAdapter.getItems(search, {
                dataListIdList: descriptor.dataListId
                  ? [descriptor.dataListId]
                  : [],
              })
            }
            getItemsPaginated={(search, pagination) =>
              optionAdapter.getItemsPaginated!(search, pagination, {
                dataListIdList: descriptor.dataListId
                  ? [descriptor.dataListId]
                  : [],
              })
            }
            renderItem={optionAdapter.renderItem}
            onSelect={handleOnDataListSelect}
            multi={descriptor.multiple}
            {...props}
          />
        );
      case TwinFieldType.selectUserV1:
        return (
          <ComboboxFormItem
            {...userAdapter}
            getById={known.user(userAdapter.getById)}
            getItems={(search) =>
              userAdapter.getItems(search, {
                userIdList: descriptor.userIdList ?? [],
              })
            }
            // The spread adapter pages through every user; keep the field's
            // own list on later pages too.
            getItemsPaginated={(search, pagination) =>
              userAdapter.getItemsPaginated!(search, pagination, {
                userIdList: descriptor.userIdList ?? [],
              })
            }
            renderItem={userAdapter.renderItem}
            onSelect={handleOnUserSelect}
            multi={descriptor.multiple}
            {...props}
          />
        );
      case TwinFieldType.selectUserLongV1:
        // NOTE: `descriptor.userFilterId` narrows the valid users server-side,
        // but /private/domain/user/search/v1 has no matching filter yet, so all
        // domain users are offered.
        return (
          <ComboboxFormItem
            {...userAdapter}
            getById={known.user(userAdapter.getById)}
            getItems={(search) => userAdapter.getItems(search)}
            renderItem={userAdapter.renderItem}
            onSelect={handleOnUserSelect}
            multi={descriptor.multiple}
            {...props}
          />
        );
      case TwinFieldType.attachmentFieldV1:
        return (
          <AttachmentImageFormItem
            {...props}
            fieldValue={props.fieldValue}
            onChange={onChange}
          />
        );

      case TwinFieldType.booleanV1:
        const checked = props.fieldValue === "true";

        if (descriptor?.checkboxType === "TOGGLE") {
          return (
            <SwitchFormItem
              {...props}
              fieldValue={checked}
              onChange={(v) => onChange?.(String(v))}
            />
          );
        }

        return (
          <CheckboxFormItem
            {...props}
            fieldValue={checked}
            onChange={(v) => onChange?.(String(v))}
          />
        );

      default:
        return (
          <TextFormItem
            className="text-destructive"
            value="This field type is not supported!"
            disabled
            {...props}
          />
        );
    }
  }

  return renderByType();
}

// Formats by the field's Java-style pattern: yyyy, MM, dd, HH, mm, ss and
// 'quoted' literals ("yyyy-MM-dd", "yyyy-MM-dd'T'HH:mm:ss", …). Without a
// pattern, falls back to date.toDateString().
//
// TODO: Evaluate replacing this with
// Intl.DateTimeFormat or a lightweight library (date-fns, Day.js, Luxon)
// to gain locale/time-zone support, better formatting options, and potentially smaller bundle size.
function formatDate(date: Date, pattern?: string): string {
  if (!pattern || Number.isNaN(date.getTime())) return date.toDateString();

  const pad = (n: number) => String(n).padStart(2, "0");
  const tokens: Record<string, string> = {
    yyyy: String(date.getFullYear()),
    MM: pad(date.getMonth() + 1),
    dd: pad(date.getDate()),
    HH: pad(date.getHours()),
    mm: pad(date.getMinutes()),
    ss: pad(date.getSeconds()),
  };

  return pattern.replace(
    /'([^']*)'|yyyy|MM|dd|HH|mm|ss/g,
    (match, literal?: string) => literal ?? tokens[match] ?? match
  );
}
