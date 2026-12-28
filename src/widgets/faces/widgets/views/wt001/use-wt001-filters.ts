import { useCallback, useMemo } from "react";
import { z } from "zod";

import { AutoFormValueInfo, AutoFormValueType } from "@/components/auto-field";

import { useDatalistOptionConfiguredSelectAdapterFactory } from "@/entities/datalist-option";
import {
  TWIN_SELF_FIELD_ID_TO_KEY_MAP,
  TwinSelfFieldId,
  TwinSelfFieldKey,
  buildTwinFieldClause,
  useTwinConfiguredSelectAdapterFactory,
} from "@/entities/twin";
import { useTwinClassConfiguredSelectAdapterFactory } from "@/entities/twin-class";
import { TwinClassField } from "@/entities/twin-class-field";
import { useTwinStatusConfiguredSelectAdapterFactory } from "@/entities/twin-status";
import { TwinFiltersBySearchId } from "@/entities/twin/server";
import { useUserConfiguredSelectAdapterFactory } from "@/entities/user";
import {
  SelectAdapter,
  SelectAdapterWithFilters,
  wrapWithPercent,
} from "@/shared/libs";

/** A WT001 filter row, with its class field resolved when it is not a base field. */
export type WT001Filter = {
  id: string;
  label: string;
  twinClassFieldId: string;
  /** Configured search that fills the drop-down; none for scalar fields. */
  searchId?: string;
  /**
   * The context of that search, re-sent as its `params` exactly as the config
   * delivers it (TWINS-990): the FE never assembles search params itself.
   */
  searchParams?: Record<string, string>;
  /** The class field behind the filter; absent for base twin fields. */
  field?: TwinClassField;
  /**
   * The fields of the chain filter form: filters on the twins this one picks
   * from. Their values narrow this filter's drop-down, not the table rows, and
   * each may carry a chain form of its own.
   */
  chainFilters?: WT001Filter[];
};

type Narrow = TwinFiltersBySearchId;
type FieldCondition = { type: string } & Record<string, unknown>;

/**
 * How one filter shows up in the panel and what its value does to the search:
 * a base field sets its own key of `narrow`, a class field adds a condition to
 * `fieldsFilter`.
 */
type FilterBinding = {
  info: AutoFormValueInfo;
  apply?: (narrow: Narrow, value: unknown) => Narrow;
  condition?: (value: unknown) => FieldCondition | undefined;
  /** A twin picker, the only kind a cascading filter can narrow. */
  twinAdapter?: SelectAdapterWithFilters<unknown, Narrow>;
};

/**
 * The filter panel of WT001 and the mapping of its values onto the `narrow` of
 * the table's configured search. Each filter comes from the widget config —
 * nothing is derived from the columns.
 */
export function useWT001Filters({ filters }: { filters: WT001Filter[] }) {
  const userAdapter = useUserConfiguredSelectAdapterFactory();
  const statusAdapter = useTwinStatusConfiguredSelectAdapterFactory();
  const optionAdapter = useDatalistOptionConfiguredSelectAdapterFactory();
  const twinAdapter = useTwinConfiguredSelectAdapterFactory();
  const twinClassAdapter = useTwinClassConfiguredSelectAdapterFactory();

  const bindings = useMemo(() => {
    const result = new Map<string, FilterBinding>();

    for (const filter of filters) {
      const binding = bindFilter(filter);
      if (binding) result.set(filterKey(filter), binding);
    }

    return result;

    /** The binding of a filter, its chain filter form wired in. */
    function bindFilter(filter: WT001Filter): FilterBinding | undefined {
      const selfKey =
        TWIN_SELF_FIELD_ID_TO_KEY_MAP[
          filter.twinClassFieldId as TwinSelfFieldId
        ];

      const binding = selfKey
        ? bindSelfField(selfKey, filter)
        : bindClassField(filter);

      if (!binding) {
        console.warn(
          `[WT001] filter "${filter.label}" (${filter.twinClassFieldId}) has a field type the panel can't filter by`
        );
        return undefined;
      }

      return filter.chainFilters?.length
        ? withChain(binding, filter, filter.chainFilters)
        : binding;
    }

    /**
     * Turns a twin picker into a picker with its own filters — the fields of
     * its chain form. Their values, mapped as if they filtered the table and
     * ANDed, narrow the twins on offer. Chains nest: a chain field may carry a
     * chain form of its own.
     */
    function withChain(
      binding: FilterBinding,
      filter: WT001Filter,
      chain: WT001Filter[]
    ): FilterBinding {
      if (!binding.twinAdapter) {
        console.warn(
          `[WT001] filter "${filter.label}" has a chain filter form, but only a twin picker can be narrowed by one`
        );
        return binding;
      }

      const chainBindings = chain.flatMap((chainFilter) => {
        const chainBinding = bindFilter(chainFilter);
        return chainBinding
          ? [{ filter: chainFilter, binding: chainBinding }]
          : [];
      });
      if (chainBindings.length === 0) return binding;

      return {
        ...binding,
        info: {
          ...binding.info,
          type: AutoFormValueType.complexCombobox,
          adapter: binding.twinAdapter,
          extraFilters: Object.fromEntries(
            chainBindings.map(({ filter, binding }) => [
              filterKey(filter),
              binding.info,
            ])
          ),
          mapExtraFilters: (values: Record<string, unknown>) =>
            chainBindings.reduce<Narrow>(
              (narrow, { filter, binding }) =>
                narrowFor(filter, binding, values[filterKey(filter)], narrow),
              {}
            ),
        } as AutoFormValueInfo,
      };
    }

    function picker(
      label: string,
      adapter: SelectAdapter<unknown>
    ): AutoFormValueInfo {
      return {
        type: AutoFormValueType.combobox,
        label,
        multi: true,
        searchPlaceholder: "Search...",
        selectPlaceholder: "Select...",
        ...adapter,
      } as AutoFormValueInfo;
    }

    function ids(value: unknown, adapter: SelectAdapter<unknown>): string[] {
      if (!Array.isArray(value)) return [];
      return value
        .map((item) =>
          typeof item === "string" ? item : (adapter.getItemKey?.(item) ?? "")
        )
        .filter(Boolean);
    }

    function setList(key: keyof Narrow, adapter: SelectAdapter<unknown>) {
      return (narrow: Narrow, value: unknown) => {
        const list = ids(value, adapter);
        return list.length ? { ...narrow, [key]: list } : narrow;
      };
    }

    function setLike(key: keyof Narrow) {
      return (narrow: Narrow, value: unknown) => {
        const list = toStrings(value).map(wrapWithPercent);
        return list.length ? { ...narrow, [key]: list } : narrow;
      };
    }

    function setExact(key: keyof Narrow) {
      return (narrow: Narrow, value: unknown) => {
        const list = toStrings(value);
        return list.length ? { ...narrow, [key]: list } : narrow;
      };
    }

    function bindSelfField(
      key: TwinSelfFieldKey,
      { label, searchId, searchParams }: WT001Filter
    ): FilterBinding | undefined {
      switch (key) {
        case "id":
          return {
            info: {
              type: AutoFormValueType.tag,
              label,
              schema: z.string().uuid("Please enter a valid UUID"),
              placeholder: "Enter UUID",
            },
            apply: setExact("twinIdList"),
          };
        case "name":
          return {
            info: { type: AutoFormValueType.tag, label },
            apply: setLike("twinNameLikeList"),
          };
        case "description":
          return {
            info: { type: AutoFormValueType.tag, label },
            apply: setLike("descriptionLikeList"),
          };
        case "externalId":
          return {
            info: { type: AutoFormValueType.tag, label },
            apply: setExact("externalIdList"),
          };
        case "mainAlias":
          return {
            info: { type: AutoFormValueType.tag, label },
            apply: setLike("mainAliasList"),
          };
        case "createdAt":
          return {
            info: { type: AutoFormValueType.dateRange, label },
            apply: (narrow, value) => {
              const range = value as { from?: string; to?: string } | undefined;
              if (!range?.from && !range?.to) return narrow;
              return {
                ...narrow,
                createdAt: {
                  from: range.from ? `${range.from}T00:00:00` : undefined,
                  to: range.to ? `${range.to}T23:59:59` : undefined,
                },
              };
            },
          };
        case "statusId": {
          const adapter = statusAdapter(
            searchId,
            searchParams
          ) as SelectAdapter<unknown>;
          return {
            info: picker(label, adapter),
            apply: setList("statusIdList", adapter),
          };
        }
        case "assignerUserId": {
          const adapter = userAdapter(searchId, {
            params: searchParams,
          }) as SelectAdapter<unknown>;
          return {
            info: picker(label, adapter),
            apply: setList("assignerUserIdList", adapter),
          };
        }
        case "authorUserId": {
          const adapter = userAdapter(searchId, {
            params: searchParams,
          }) as SelectAdapter<unknown>;
          return {
            info: picker(label, adapter),
            apply: setList("createdByUserIdList", adapter),
          };
        }
        case "headTwinId": {
          const adapter = twinAdapter({
            searchId,
            searchParams,
          }) as SelectAdapterWithFilters<unknown, Narrow>;
          return {
            info: picker(label, adapter),
            apply: setList("headTwinIdList", adapter),
            twinAdapter: adapter,
          };
        }
        case "twinClassId": {
          // The configured twin-class search narrows the options (e.g. to
          // document types); without one, or when it fails, every class.
          const adapter = twinClassAdapter(
            searchId,
            searchParams
          ) as SelectAdapter<unknown>;
          return {
            info: picker(label, adapter),
            apply: setList("twinClassIdList", adapter),
          };
        }
        case "tags":
        case "markers":
        case "flavorDataListOptionId": {
          const adapter = optionAdapter({
            searchId,
            params: searchParams,
          }) as SelectAdapter<unknown>;
          const narrowKey = (
            {
              tags: "tagDataListOptionIdList",
              markers: "markerDataListOptionIdList",
              flavorDataListOptionId: "flavorDataListOptionIdList",
            } as const
          )[key];
          return {
            info: picker(label, adapter),
            apply: setList(narrowKey, adapter),
          };
        }
        default:
          return undefined;
      }
    }

    function bindClassField({
      label,
      searchId,
      searchParams,
      field,
    }: WT001Filter): FilterBinding | undefined {
      const fieldType = field?.descriptor?.fieldType as string | undefined;

      switch (fieldType) {
        case "textV1":
          return {
            info: { type: AutoFormValueType.tag, label },
            condition: (value) => {
              const list = toStrings(value).map(wrapWithPercent);
              return list.length
                ? { type: "TwinFieldSearchTextV1", valueLikeAnyOfList: list }
                : undefined;
            },
          };
        case "numericFieldV1":
          return {
            info: { type: AutoFormValueType.numberRange, label },
            condition: (value) => {
              const range = value as { from?: number; to?: number } | undefined;
              if (range?.from == null && range?.to == null) return undefined;
              return {
                type: "TwinFieldSearchNumericV1",
                moreThen: range.from != null ? String(range.from) : undefined,
                lessThen: range.to != null ? String(range.to) : undefined,
              };
            },
          };
        case "dateScrollV1":
          return {
            info: { type: AutoFormValueType.dateRange, label },
            condition: (value) => {
              const range = value as { from?: string; to?: string } | undefined;
              if (!range?.from && !range?.to) return undefined;
              return {
                type: "TwinFieldSearchDateV1",
                moreThenOrEquals: range.from
                  ? `${range.from}T00:00:00`
                  : undefined,
                lessThenOrEquals: range.to ? `${range.to}T23:59:59` : undefined,
              };
            },
          };
        case "booleanV1":
          return {
            info: {
              type: AutoFormValueType.boolean,
              label,
              hasIndeterminate: true,
            },
            condition: (value) =>
              typeof value === "boolean"
                ? { type: "TwinFieldSearchBooleanV1", value }
                : undefined,
          };
        case "selectListV1":
        case "selectLongV1":
        case "selectSharedInHeadV1": {
          // Without a configured search (or when it fails) the options still
          // come from the field's own list, not from every list there is.
          const adapter = optionAdapter({
            searchId,
            params: searchParams,
            dataListId: (
              field?.descriptor as { dataListId?: string } | undefined
            )?.dataListId,
          }) as SelectAdapter<unknown>;
          return {
            info: picker(label, adapter),
            condition: (value) => {
              const list = ids(value, adapter);
              return list.length
                ? { type: "TwinFieldSearchListV1", optionsAnyOfList: list }
                : undefined;
            },
          };
        }
        case "selectUserV1":
        case "selectUserLongV1": {
          const adapter = userAdapter(searchId, {
            params: searchParams,
          }) as SelectAdapter<unknown>;
          return {
            info: picker(label, adapter),
            condition: (value) => {
              const list = ids(value, adapter);
              return list.length
                ? { type: "TwinFieldSearchUserV1", idList: list }
                : undefined;
            },
          };
        }
        case "selectLinkV1":
        case "selectLinkLongV1": {
          const adapter = twinAdapter({
            searchId,
            searchParams,
          }) as SelectAdapterWithFilters<unknown, Narrow>;
          return {
            info: picker(label, adapter),
            condition: (value) => {
              const list = ids(value, adapter);
              return list.length
                ? { type: "TwinFieldSearchIdV1", idList: list }
                : undefined;
            },
            twinAdapter: adapter,
          };
        }
        default:
          return undefined;
      }
    }
  }, [
    filters,
    userAdapter,
    statusAdapter,
    optionAdapter,
    twinAdapter,
    twinClassAdapter,
  ]);

  const filtersInfo = useMemo(
    () =>
      Object.fromEntries(
        [...bindings].map(([key, binding]) => [key, binding.info])
      ),
    [bindings]
  );

  const mapFiltersToPayload = useCallback(
    (values: Record<string, unknown>): Narrow => {
      let narrow: Narrow = {};

      for (const filter of filters) {
        const key = filterKey(filter);
        const binding = bindings.get(key);
        if (binding) narrow = narrowFor(filter, binding, values[key], narrow);
      }

      return narrow;
    },
    [filters, bindings]
  );

  return useMemo(
    () => ({ filtersInfo, mapFiltersToPayload }),
    [filtersInfo, mapFiltersToPayload]
  );
}

/**
 * Adds one filter value to a `narrow`: a base field sets its own key, a class
 * field adds a clause to `fieldsFilter` (clauses are ANDed, the conditions of a
 * clause ORed).
 */
function narrowFor(
  filter: WT001Filter,
  binding: FilterBinding,
  value: unknown,
  narrow: Narrow
): Narrow {
  if (isEmptyValue(value)) return narrow;

  let result = binding.apply ? binding.apply(narrow, value) : narrow;

  const condition = binding.condition?.(value);
  if (condition) {
    result = {
      ...result,
      fieldsFilter: {
        ...result.fieldsFilter,
        clauses: [
          ...(result.fieldsFilter?.clauses ?? []),
          buildTwinFieldClause([
            {
              twinClassFieldId: filter.twinClassFieldId,
              twinFieldSearch: condition,
            },
          ]),
        ],
      },
    };
  }

  return result;
}

// The filter id is a UUID, which can start with a digit; the prefix keeps the
// form from reading it as an array index.
function filterKey(filter: WT001Filter) {
  return `filter_${filter.id}`;
}

function toStrings(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [value];
  return list
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function isEmptyValue(value: unknown) {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  );
}
