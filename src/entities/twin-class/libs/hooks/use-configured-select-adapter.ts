import { useCallback, useContext, useRef } from "react";

import { PrivateApiContext } from "@/shared/api";
import {
  SelectAdapter,
  createConfiguredSelectAdapter,
  isPopulatedString,
  wrapWithPercent,
} from "@/shared/libs";

import { TwinClass_DETAILED } from "../../api";
import { hydrateTwinClassFromMap } from "../helpers";
import { useTwinClassSelectAdapter } from "./use-select-adapter";

/**
 * Builds twin-class pickers backed by a configured twin-class search
 * (`/private/twin_class/search/{searchId}/v1`), or by the plain class search
 * when there is none or it fails.
 */
export function useTwinClassConfiguredSelectAdapterFactory(): (
  searchId?: string,
  /** The search context, passed on as the config delivers it. */
  params?: Record<string, string>
) => SelectAdapter<TwinClass_DETAILED> {
  const api = useContext(PrivateApiContext);
  // The plain adapter is rebuilt every render; reading it through a ref keeps
  // the factory stable so the pickers built from it are not rebuilt too.
  const plain = useTwinClassSelectAdapter();
  const plainRef = useRef(plain);
  plainRef.current = plain;

  return useCallback(
    (searchId?: string, params?: Record<string, string>) =>
      createConfiguredSelectAdapter<TwinClass_DETAILED>({
        configured: searchId
          ? async (query, pagination) => {
              const { data, error } = await api.twinClass.searchBySearchId({
                searchId,
                params,
                pagination,
                narrow: isPopulatedString(query)
                  ? { nameI18nLikeList: [wrapWithPercent(query)] }
                  : {},
              });
              if (error || !data) throw new Error("Twin class search failed");
              return (data.twinClassList ?? []).map((dto) =>
                hydrateTwinClassFromMap(dto, data.relatedObjects)
              );
            }
          : undefined,
        fallback: async (query, pagination) =>
          (await plainRef.current.getItemsPaginated!(
            query,
            pagination
          )) as TwinClass_DETAILED[],
        getById: (id) => plainRef.current.getById(id),
        getItemKey: (twinClass) => twinClass.id ?? "",
        renderItem: (twinClass) => plainRef.current.renderItem(twinClass),
      }),
    [api]
  );
}
