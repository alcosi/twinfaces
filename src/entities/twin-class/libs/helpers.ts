import { DataListsMap } from "@/entities/datalist";
import { Featurer_DETAILED } from "@/entities/featurer";
import { Permission } from "@/entities/permission";
import { TwinClassField } from "@/entities/twin-class-field";
import { RelatedObjects } from "@/shared/api";

import { extendFeaturerParams } from "../../../features/featurer/utils/helpers";
import {
  Rule_DETAILED,
  TwinClass,
  TwinClassBaseV1,
  TwinClassCreateRq,
  TwinClassDynamicMarker,
  TwinClassDynamicMarker_DETAILED,
  TwinClass_DETAILED,
} from "../api";
import { TwinClassFieldValues } from "./types";

export const hydrateTwinClassFromMap = (
  dto: TwinClass,
  relatedObjects?: RelatedObjects
): TwinClass_DETAILED => {
  const hydrated: TwinClass_DETAILED = Object.assign(
    {},
    dto
  ) as TwinClass_DETAILED;

  if (!relatedObjects) return hydrated;

  if (dto.headClassId && relatedObjects.twinClassMap) {
    hydrated.headClass = relatedObjects.twinClassMap[
      dto.headClassId
    ] as TwinClassBaseV1;
  }

  if (dto.extendsClassId && relatedObjects.twinClassMap) {
    hydrated.extendsClass = relatedObjects.twinClassMap[dto.extendsClassId];
  }

  if (dto.markersDataListId && relatedObjects.dataListsMap) {
    hydrated.markerMap = relatedObjects.dataListsMap[
      dto.markersDataListId
    ] as DataListsMap;
  }

  if (dto.tagsDataListId && relatedObjects.dataListsMap) {
    hydrated.tagMap = relatedObjects.dataListsMap[
      dto.tagsDataListId
    ] as DataListsMap;
  }

  if (dto.flavorsDataListId && relatedObjects.dataListsMap) {
    hydrated.flavorMap = relatedObjects.dataListsMap[
      dto.flavorsDataListId
    ] as DataListsMap;
  }

  if (dto.headHunterFeaturerId && relatedObjects.featurerMap) {
    hydrated.headHunterFeaturer = relatedObjects.featurerMap[
      dto.headHunterFeaturerId
    ] as Featurer_DETAILED;
  }

  if (dto.viewPermissionId && relatedObjects.permissionMap) {
    hydrated.viewPermission = relatedObjects.permissionMap[
      dto.viewPermissionId
    ] as Permission;
  }

  if (dto.createPermissionId && relatedObjects.permissionMap) {
    hydrated.createPermission = relatedObjects.permissionMap[
      dto.createPermissionId
    ] as Permission;
  }

  if (dto.fieldIds && relatedObjects.twinClassFieldMap) {
    hydrated.fields = dto.fieldIds.reduce<TwinClassField[]>((acc, id) => {
      const field = relatedObjects.twinClassFieldMap?.[id];
      if (field) acc.push(field);

      return acc;
    }, []);
  }

  if (dto.statusIds && relatedObjects.statusMap) {
    hydrated.statuses = dto.statusIds.reduce(
      (acc, id) => {
        const status = relatedObjects.statusMap?.[id];
        if (status) acc.push(status);

        return acc;
      },
      [] as NonNullable<TwinClass["statuses"]>
    );
  }

  if (hydrated.headHunterParams && hydrated.headHunterFeaturer?.params) {
    hydrated.headHunterDetailedParams = extendFeaturerParams(
      hydrated.headHunterParams,
      hydrated.headHunterFeaturer.params,
      relatedObjects
    );
  }

  if (dto.twinClassFreezeId && relatedObjects.twinClassFreezeMap) {
    hydrated.twinClassFreeze =
      relatedObjects.twinClassFreezeMap[dto.twinClassFreezeId];
  }
  return hydrated;
};

export const hydrateTwinClassDynamicMarkerFromMap = (
  dto: TwinClassDynamicMarker,
  relatedObjects?: RelatedObjects
): TwinClassDynamicMarker_DETAILED => {
  const hydrated: TwinClassDynamicMarker_DETAILED = Object.assign(
    {},
    dto
  ) as TwinClassDynamicMarker_DETAILED;

  if (!relatedObjects) return hydrated;

  if (dto.twinClassId && relatedObjects.twinClassMap) {
    hydrated.twinClass = relatedObjects.twinClassMap[dto.twinClassId];
  }

  if (dto.markerDataListOptionId && relatedObjects.dataListsOptionMap) {
    hydrated.markerDataListOption =
      relatedObjects.dataListsOptionMap[dto.markerDataListOptionId];
  }

  if (dto.twinValidatorSetId && relatedObjects.twinValidatorSetMap) {
    hydrated.twinValidatorSet =
      relatedObjects.twinValidatorSetMap[dto.twinValidatorSetId];
  }

  return hydrated;
};

export const hydrateRuleFromMap = (
  dto: Rule_DETAILED,
  relatedObjects?: RelatedObjects
): Rule_DETAILED => {
  const hydrated: Rule_DETAILED = Object.assign({}, dto) as Rule_DETAILED;

  if (dto.fieldOverwriterFeaturerId && relatedObjects?.featurerMap) {
    hydrated.fieldOverwriterFeaturer =
      relatedObjects.featurerMap[dto.fieldOverwriterFeaturerId];
  }

  if (
    hydrated.fieldOverwriterParams &&
    hydrated.fieldOverwriterFeaturer?.params
  ) {
    hydrated.fieldOverwriterDetailedParams = extendFeaturerParams(
      hydrated.fieldOverwriterParams,
      hydrated.fieldOverwriterFeaturer.params,
      relatedObjects
    );
  }

  return hydrated;
};

/**
 * Shared by the twin-classes table and the cascading create panel, so both post
 * the very same body.
 */
export function buildTwinClassCreateRq(
  values: TwinClassFieldValues
): TwinClassCreateRq {
  return {
    twinClassCreates: [
      {
        key: values.key,
        nameI18n: {
          translationInCurrentLocale: values.name,
          translations: {},
        },
        descriptionI18n: values.description
          ? { translationInCurrentLocale: values.description, translations: {} }
          : undefined,
        abstractClass: values.abstractClass,
        segment: values.segment,
        assigneeRequired: values.assigneeRequired,
        ownerType: values.ownerType,
        headTwinClassId: values.headTwinClass?.[0]?.id,
        headHunterFeaturerId: values.headHunterFeaturerId,
        headHunterParams: values.headHunterParams,
        extendsTwinClassId: values.extendsTwinClassId || undefined,
        markerDataListId: values.markerDataListId || undefined,
        tagDataListId: values.tagDataListId || undefined,
        // Create DTO spells it singular, while TwinClassV1 response uses flavorsDataListId.
        flavorDataListId: values.flavorDataListId || undefined,
        autoCreatePermissions: values.autoCreatePermissions,
        uniqueName: values.uniqueName,
        autoCreateTwinflow: values.autoCreateTwinflow,
        // The pair is only honoured when the class doesn't mint its own.
        viewPermissionId: !values.autoCreatePermissions
          ? values.viewPermissionId
          : undefined,
        createPermissionId: !values.autoCreatePermissions
          ? values.createPermissionId
          : undefined,
        permissionSchemaSpace: values.permissionSchemaSpace,
        twinflowSchemaSpace: values.twinflowSchemaSpace,
        twinClassSchemaSpace: values.twinClassSchemaSpace,
        aliasSpace: values.aliasSpace,
      },
    ],
  };
}

/**
 * The class icon for the current theme: `iconDark` in the dark theme,
 * `iconLight` otherwise; falls back to the other one when a class has a
 * single icon.
 */
export function getTwinClassThemeIcon(
  twinClass: { iconLight?: string; iconDark?: string } | undefined,
  theme: string | undefined
): string | undefined {
  if (!twinClass) return undefined;

  const [preferred, fallback] =
    theme === "dark"
      ? [twinClass.iconDark, twinClass.iconLight]
      : [twinClass.iconLight, twinClass.iconDark];

  return preferred || fallback || undefined;
}
