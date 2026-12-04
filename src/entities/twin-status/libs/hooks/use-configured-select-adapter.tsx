import { useCallback, useContext, useRef } from "react";

import { PrivateApiContext } from "@/shared/api";
import {
  SelectAdapter,
  createConfiguredSelectAdapter,
  isPopulatedString,
  wrapWithPercent,
} from "@/shared/libs";

import { TwinStatus } from "../../api";
import { hydrateTwinStatusFromMap } from "../helpers";
import { useTwinStatusSelectAdapter } from "./use-select-adapter";

/**
 * Builds status pickers backed by a configured status search (`searchId`), or
 * by the plain status search when there is none or it fails.
 */
export function useTwinStatusConfiguredSelectAdapterFactory(): (
  searchId?: string
) => SelectAdapter<TwinStatus> {
  const api = useContext(PrivateApiContext);
  // The plain adapter is rebuilt every render; reading it through a ref keeps
  // the factory stable so the pickers built from it are not rebuilt too.
  const plain = useTwinStatusSelectAdapter();
  const plainRef = useRef(plain);
  plainRef.current = plain;

  return useCallback(
    (searchId?: string) =>
      createConfiguredSelectAdapter<TwinStatus>({
        configured: searchId
          ? async (query, pagination) => {
              const { data, error } = await api.twinStatus.searchConfigured({
                searchId,
                pagination,
                narrow: isPopulatedString(query)
                  ? { nameI18nLikeList: [wrapWithPercent(query)] }
                  : undefined,
              });
              if (error || !data) throw new Error("Status search failed");
              return (data.statuses ?? []).map((dto) =>
                hydrateTwinStatusFromMap(dto, data.relatedObjects)
              );
            }
          : undefined,
        fallback: (query, pagination) =>
          plainRef.current.getItemsPaginated!(query, pagination),
        getById: (id) => plainRef.current.getById(id),
        getItemKey: (status) => status.id ?? "",
        renderItem: (status) => plainRef.current.renderItem(status),
      }),
    [api]
  );
}
