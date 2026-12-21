import { z } from "zod";

import { AutoFormValueInfo, AutoFormValueType } from "@/components/auto-field";

import {
  useDatalistOptionFilters,
  useDatalistOptionSelectAdapterWithFilters,
} from "@/entities/datalist-option";
import { FaceWT001 } from "@/entities/face";
import {
  TwinClass_DETAILED,
  useTwinClassFilters,
  useTwinClassSelectAdapterWithFilters,
} from "@/entities/twin-class";
import {
  useStatusFilters,
  useTwinStatusSelectAdapterWithFilters,
} from "@/entities/twin-status";
import { TwinFilterKeys, TwinFilters } from "@/entities/twin/server";
import {
  useUserFilters,
  useUserSelectAdapterWithFilters,
} from "@/entities/user";
import {
  type FilterFeature,
  isObject,
  isPopulatedArray,
  isTruthy,
  isUndefined,
  keyBy,
  toArray,
  toArrayOfString,
  wrapWithPercent,
} from "@/shared/libs";

import {
  TWIN_CLASS_FIELD_TYPE_TO_SEARCH_PAYLOAD,
  TWIN_SELF_FIELD_KEY_TO_ID_MAP,
} from "../constants";
import { SearchableTwinFieldType } from "../types";
import { useTwinSelectAdapterWithFilters } from "./use-select-adapter-with-filters";

export function useTwinFilters({
  baseTwinClassId,
  twinClassFields,
  enabledColumns,
}: {
  baseTwinClassId?: string;
  twinClassFields?: TwinClass_DETAILED["fields"];
  enabledColumns?: FaceWT001["columns"];
}): FilterFeature<TwinFilterKeys, TwinFilters> {
  const createdByUserAdapter = useUserSelectAdapterWithFilters();
  const assignerUserAdapter = useUserSelectAdapterWithFilters();
  const headTwinAdapter = useTwinSelectAdapterWithFilters();
  const dataListOptionAdapter = useDatalistOptionSelectAdapterWithFilters();

  const tcAdapter = useTwinClassSelectAdapterWithFilters();
  const tsAdapter = useTwinStatusSelectAdapterWithFilters();

  const {
    buildFilterFields: buildDataListOptionFilters,
    mapFiltersToPayload: mapDataListOptionFilters,
  } = useDatalistOptionFilters({});

  const {
    buildFilterFields: buildTwinClassFilters,
    mapFiltersToPayload: mapTwinClassFilters,
  } = useTwinClassFilters();

  const {
    buildFilterFields: buildUserFilters,
    mapFiltersToPayload: mapUserFilters,
  } = useUserFilters();

  const {
    buildFilterFields: buildStatusFilters,
    mapFiltersToPayload: mapStatusFilters,
  } = useStatusFilters({ enabledFilters: undefined });

  function buildFilterFields(
    filters?: TwinFilterKeys[]
  ): Partial<Record<TwinFilterKeys, AutoFormValueInfo>> {
    const columnById = keyBy(
      enabledColumns ?? [],
      (col) => col.twinClassFieldId!
    );

    const selfFilters: Partial<Record<TwinFilterKeys, AutoFormValueInfo>> = {
      twinIdList: {
        type: AutoFormValueType.tag,
        label: columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["id"]]?.label ?? "ID",
        schema: z.string().uuid("Please enter a valid UUID"),
        placeholder: "Enter UUID",
      },
      twinClassIdList: {
        type: AutoFormValueType.complexCombobox,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["twinClassId"]]?.label ??
          "Twin Class",
        adapter: tcAdapter,
        multi: true,
        extraFilters: buildTwinClassFilters(),
        mapExtraFilters: (filters) => mapTwinClassFilters(filters),
        searchPlaceholder: "Search...",
        selectPlaceholder: "Select...",
      },

      statusIdList: {
        type: AutoFormValueType.complexCombobox,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["statusId"]]?.label ??
          "Status",
        adapter: tsAdapter,
        multi: true,
        extraFilters: buildStatusFilters(),
        mapExtraFilters: (filters) => mapStatusFilters(filters),
        searchPlaceholder: "Search...",
        selectPlaceholder: "Select...",
      },

      twinNameLikeList: {
        type: AutoFormValueType.tag,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["name"]]?.label ?? "Name",
      },
      mainAliasList: {
        type: AutoFormValueType.tag,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["mainAlias"]]?.label ??
          "Alias",
      },
      externalIdList: {
        type: AutoFormValueType.tag,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["externalId"]]?.label ??
          "External ID",
      },
      descriptionLikeList: {
        type: AutoFormValueType.string,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["description"]]?.label ??
          "Description",
      },
      headTwinIdList: {
        type: AutoFormValueType.complexCombobox,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["headTwinId"]]?.label ??
          "Head",
        multi: true,
        adapter: headTwinAdapter,
        // NOTE: extraFilters intentionally left empty — using useTwinFilters here
        // would recurse (this is the Twin filters hook itself).
        extraFilters: {},
        searchPlaceholder: "Search...",
        selectPlaceholder: "Select...",
      },
      createdByUserIdList: {
        type: AutoFormValueType.complexCombobox,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["authorUserId"]]?.label ??
          "Author",
        multi: true,
        adapter: createdByUserAdapter,
        extraFilters: buildUserFilters(),
        mapExtraFilters: (filters) => mapUserFilters(filters),
        searchPlaceholder: "Search...",
        selectPlaceholder: "Select...",
      },
      assignerUserIdList: {
        type: AutoFormValueType.complexCombobox,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["assignerUserId"]]?.label ??
          "Assignee",
        multi: true,
        adapter: assignerUserAdapter,
        extraFilters: buildUserFilters(),
        mapExtraFilters: (filters) => mapUserFilters(filters),
        searchPlaceholder: "Search...",
        selectPlaceholder: "Select...",
      },
      flavorDataListOptionIdList: {
        type: AutoFormValueType.complexCombobox,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["flavorDataListOptionId"]]
            ?.label ?? "Flavor",
        multi: true,
        adapter: dataListOptionAdapter,
        extraFilters: buildDataListOptionFilters(),
        mapExtraFilters: (filters) => mapDataListOptionFilters(filters),
        searchPlaceholder: "Search...",
        selectPlaceholder: "Select",
      },
      createdAt: {
        type: AutoFormValueType.dateRange,
        label:
          columnById[TWIN_SELF_FIELD_KEY_TO_ID_MAP["createdAt"]]?.label ??
          "Created at",
      },
    } as const;

    const filteredSelfFilters = filters
      ? filters.reduce(
          (acc, key) => {
            const filter = selfFilters[key];

            if (isTruthy(filter)) {
              acc[key] = filter;
            }
            return acc;
          },
          {} as Partial<Record<TwinFilterKeys, AutoFormValueInfo>>
        )
      : selfFilters;

    const inheritedFields =
      twinClassFields?.reduce<Record<string, AutoFormValueInfo>>(
        (acc, field) => {
          const column = enabledColumns?.find(
            (col) => col.twinClassFieldId === field.id
          );

          acc[`fields.${field.key}`] = {
            type: AutoFormValueType.twinField,
            label: column?.label ?? field.name,
            twinClassId: baseTwinClassId!,
            descriptor: field.descriptor,
          };

          return acc;
        },
        {}
      ) ?? {};

    return { ...filteredSelfFilters, ...inheritedFields };
  }

  function mapFiltersToPayload(
    filters: Record<TwinFilterKeys, unknown>
  ): TwinFilters {
    const fields =
      isObject(filters.fields) && isPopulatedArray(twinClassFields)
        ? mapInheritedFieldFiltersToPayload(
            filters.fields as Record<string, string | undefined>,
            twinClassFields
          )
        : {};

    const createdAt = filters.createdAt as { from?: string; to?: string };

    const result: TwinFilters = {
      twinIdList: toArrayOfString(toArray(filters.twinIdList), "id"),
      twinNameLikeList: toArrayOfString(
        toArray(filters.twinNameLikeList),
        "name"
      ).map(wrapWithPercent),
      twinClassIdList: toArrayOfString(toArray(filters.twinClassIdList), "id"),
      statusIdList: toArrayOfString(toArray(filters.statusIdList), "id"),
      createdByUserIdList: toArrayOfString(
        toArray(filters.createdByUserIdList),
        "userId"
      ),
      assignerUserIdList: toArrayOfString(
        toArray(filters.assignerUserIdList),
        "userId"
      ),
      descriptionLikeList: toArrayOfString(
        toArray(filters.descriptionLikeList),
        "description"
      ).map(wrapWithPercent),
      headTwinIdList: toArrayOfString(toArray(filters.headTwinIdList), "id"),
      // LIKE with `%` on the backend: match a part of the alias.
      mainAliasList: toArrayOfString(toArray(filters.mainAliasList)).map(
        wrapWithPercent
      ),
      externalIdList: toArrayOfString(toArray(filters.externalIdList)),
      flavorDataListOptionIdList: toArrayOfString(
        toArray(filters.flavorDataListOptionIdList),
        "id"
      ),
      createdAt: {
        from: createdAt?.from ? `${createdAt.from}T00:00:00` : "",
        to: createdAt?.to ? `${createdAt.to}T23:59:59` : "",
      },
      // `fields` was unified to a JSON-encoded string in the schema (deprecated
      // in favour of `fieldsFilter`). Only serialize it when a dynamic-field
      // filter is actually set — sending the always-present "{}" for "no
      // filter" broke /private/twin/search/v4 (an empty-but-non-null `fields`
      // is treated differently from an absent one). `undefined` is dropped
      // when the request body is JSON-serialized, so this omits the key
      // entirely instead of sending an empty filter.
      fields:
        Object.keys(fields).length > 0 ? JSON.stringify(fields) : undefined,
    };

    return result;
  }

  return { buildFilterFields, mapFiltersToPayload };
}

function mapInheritedFieldFiltersToPayload(
  filterFields: Record<string, string | undefined>,
  twinClassFields: NonNullable<TwinClass_DETAILED["fields"]>
): Record<string, { type: string }> {
  return twinClassFields.reduce<Record<string, { type: string }>>(
    (acc, { id: fieldId, key: fieldKey, descriptor }) => {
      if (
        isUndefined(fieldId) ||
        isUndefined(fieldKey) ||
        isUndefined(descriptor?.fieldType) ||
        isUndefined(filterFields[fieldKey])
      ) {
        return acc;
      }

      acc[fieldId] = TWIN_CLASS_FIELD_TYPE_TO_SEARCH_PAYLOAD[
        descriptor.fieldType as SearchableTwinFieldType
      ](filterFields[fieldKey]!);

      return acc;
    },
    {}
  );
}
