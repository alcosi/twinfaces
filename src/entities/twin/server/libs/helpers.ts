import { DataListOptionV1 } from "@/entities/datalist-option";
import { TwinClass_DETAILED } from "@/entities/twin-class";
import { TwinClassField } from "@/entities/twin-class-field";
import { TwinFlowTransition } from "@/entities/twin-flow-transition";
import { TwinFieldUI, hydrateTwinFieldFromMap } from "@/entities/twinField";
import { RelatedObjects } from "@/shared/api";
import { isBoolean } from "@/shared/libs";

import { Twin, Twin_HYDRATED } from "../api";

/** The icon URL behind a twin's `iconResourceId`, once its resource is loaded. */
function getTwinIconUrl(
  twin: Twin,
  resourceMap: RelatedObjects["resourceMap"]
): string | undefined {
  return twin.iconResourceId
    ? resourceMap?.[twin.iconResourceId]?.storageLink || undefined
    : undefined;
}

/**
 * The related objects with every twin in `twinMap` carrying its `iconUrl`, so
 * a head, a forward link or a link field's twin shows its icon too.
 */
function withTwinIcons(relatedObjects: RelatedObjects): RelatedObjects {
  const { twinMap, resourceMap } = relatedObjects;
  if (!twinMap || !resourceMap) return relatedObjects;

  return {
    ...relatedObjects,
    twinMap: Object.fromEntries(
      Object.entries(twinMap).map(([id, twin]) => [
        id,
        { ...twin, iconUrl: getTwinIconUrl(twin, resourceMap) },
      ])
    ),
  };
}

export function hydrateTwinFromMap<T extends Twin_HYDRATED>(
  dto: Twin,
  related?: RelatedObjects
): T {
  const hydrated = { ...dto } as T;

  if (!related?.twinClassMap) return hydrated;

  const relatedObjects = withTwinIcons(related);
  hydrated.iconUrl = getTwinIconUrl(dto, relatedObjects.resourceMap);

  if (dto.statusId && relatedObjects.statusMap) {
    hydrated.status = relatedObjects.statusMap[dto.statusId];
  }

  if (dto.twinClassId) {
    hydrated.twinClass = related.twinClassMap[
      dto.twinClassId
    ] as TwinClass_DETAILED;
  }

  if (dto.authorUserId && relatedObjects.userMap) {
    hydrated.authorUser = relatedObjects.userMap[dto.authorUserId];
  }

  if (dto.assignerUserId && relatedObjects.userMap) {
    hydrated.assignerUser = relatedObjects.userMap[dto.assignerUserId];
  }

  if (dto.ownerUserId && relatedObjects.userMap) {
    hydrated.ownerUser = relatedObjects.userMap[dto.ownerUserId];

    if (relatedObjects.userGroupMap) {
      hydrated.ownerUserGroups = hydrated.ownerUser?.userGroupIds?.reduce<
        NonNullable<T["ownerUserGroups"]>
      >((acc, groupId) => {
        const group = relatedObjects.userGroupMap?.[groupId];
        if (group) acc.push(group);

        return acc;
      }, []);
    }
  }

  if (dto.headTwinId && relatedObjects.twinMap) {
    hydrated.headTwin = relatedObjects.twinMap[dto.headTwinId];
  }

  if (dto.links?.forwardLinks && relatedObjects.twinMap) {
    hydrated.forwardLinkedTwins = Object.values(dto.links.forwardLinks).reduce<
      NonNullable<T["forwardLinkedTwins"]>
    >((acc, link) => {
      const twin = link.dstTwinId
        ? relatedObjects.twinMap?.[link.dstTwinId]
        : undefined;
      if (twin) acc.push(twin);

      return acc;
    }, []);
  }

  if (dto.tagIdList && relatedObjects.dataListsOptionMap) {
    hydrated.tags = dto.tagIdList.reduce<DataListOptionV1[]>((acc, id) => {
      const tag = relatedObjects.dataListsOptionMap?.[id];
      if (tag) acc.push(tag);

      return acc;
    }, []);
  }

  if (dto.markerIdList && relatedObjects.dataListsOptionMap) {
    hydrated.markers = dto.markerIdList.reduce<DataListOptionV1[]>(
      (acc, id) => {
        const marker = relatedObjects.dataListsOptionMap?.[id];
        if (marker) acc.push(marker);

        return acc;
      },
      []
    );
  }

  if (dto.flavorDataListOptionId && relatedObjects.dataListsOptionMap) {
    hydrated.flavor =
      relatedObjects.dataListsOptionMap[dto.flavorDataListOptionId];
  }

  if (dto.transitionsIdList && relatedObjects.transitionsMap) {
    hydrated.transitions = dto.transitionsIdList.reduce<TwinFlowTransition[]>(
      (acc, id) => {
        const transition = relatedObjects.transitionsMap?.[id];
        if (transition) acc.push(transition);

        return acc;
      },
      []
    );
  }

  if (dto.fields && relatedObjects?.twinClassFieldMap) {
    hydrated.fields = Object.entries(dto.fields).reduce<
      Record<string, TwinFieldUI>
    >((acc, entry) => {
      const field = hydrateTwinFieldFromMap({ dto: entry, relatedObjects });
      acc[field.key] = field;
      return acc;
    }, {});
  }

  if (relatedObjects?.twinClassFieldMap) {
    hydrated.fields = Object.values(relatedObjects.twinClassFieldMap).reduce<
      Record<string, TwinFieldUI>
    >((acc, field) => {
      if (field.descriptor?.fieldType === "attachmentFieldV1") {
        const attachment = dto.attachments?.find(
          (att) => att.twinClassFieldId === field.id
        );

        acc[field.key!] = {
          ...(field as Required<TwinClassField>),
          value: attachment?.storageLink ?? "",
        } as TwinFieldUI;
      }
      return acc;
    }, hydrated.fields ?? {});
  }

  if (dto.fieldsMap && hydrated.fields) {
    Object.values(dto.fieldsMap).forEach((fMapEntry) => {
      const fieldKey = fMapEntry.key;
      const hydratedField = hydrated.fields?.[fieldKey!];

      if (!hydratedField) return;

      if (fMapEntry.fieldAttributes) {
        hydratedField.attributes = Object.values(fMapEntry.fieldAttributes);
      }

      if (isBoolean(fMapEntry.editable)) {
        hydratedField.editable = fMapEntry.editable;
      }
    });
  }

  return hydrated;
}
