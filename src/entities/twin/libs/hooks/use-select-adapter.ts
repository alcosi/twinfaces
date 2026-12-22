import {
  Twin,
  TwinFilters,
  TwinSimpleFilters,
  Twin_DETAILED,
} from "@/entities/twin/server";
import {
  SelectAdapter,
  createFixedSelectAdapter,
  isPopulatedString,
  isUndefined,
  shortenUUID,
  wrapWithPercent,
} from "@/shared/libs";

import {
  useFetchValidHeadTwins,
  useTwinFetchByIdV2,
  useTwinSearch,
  useValidTwinsForLink,
} from "../../api/hooks";
import { TwinBasicFields, TwinTouchIds } from "../constants";
import { formatTwinDisplay } from "../helpers";

export function useTwinSelectAdapter(): SelectAdapter<Twin_DETAILED> {
  const { searchTwins } = useTwinSearch();
  const { fetchTwinById } = useTwinFetchByIdV2();

  async function getById(id: string) {
    const data = await fetchTwinById(id);
    return data as Twin_DETAILED;
  }

  async function getItems(
    search: string,
    filters?: TwinFilters,
    pagination: { pageIndex: number; pageSize: number } = {
      pageIndex: 0,
      pageSize: 10,
    }
  ) {
    const response = await searchTwins({
      pagination,
      filters: {
        twinNameLikeList: isPopulatedString(search)
          ? [wrapWithPercent(search)]
          : filters?.twinNameLikeList,
        ...filters,
      },
    });
    return response.data as Twin_DETAILED[];
  }

  function renderItem({ mainAlias, name, id }: Twin_DETAILED) {
    const twinName = isPopulatedString(name) ? name : shortenUUID(id);

    if (isPopulatedString(mainAlias)) {
      return `${mainAlias} : ${twinName}`;
    }

    return twinName;
  }

  return {
    getById,
    getItems: (search, options) => getItems(search, options as TwinFilters),
    getItemsPaginated: (search, pagination, options) =>
      getItems(search, options as TwinFilters | undefined, pagination),
    renderItem,
  };
}

export function useTwinBasicFieldSelectAdapter(): SelectAdapter<
  (typeof TwinBasicFields)[number]
> {
  return createFixedSelectAdapter(TwinBasicFields);
}

export function useTwinTouchIdSelectAdapter(): SelectAdapter<
  (typeof TwinTouchIds)[number]
> {
  return createFixedSelectAdapter(TwinTouchIds);
}

/**
 * The twins a new twin of the class may have as its head
 * (`/twin_class/{twinClassId}/valid_heads/v1`), page by page.
 */
export function useValidHeadsSelectAdapter({
  twinClassId,
}: {
  twinClassId: string;
}): SelectAdapter<Twin_DETAILED> {
  const { fetchTwinById } = useTwinFetchByIdV2();
  const { fetchValidHeadTwins } = useFetchValidHeadTwins();

  async function getById(id: string) {
    return (await fetchTwinById(id)) as Twin_DETAILED;
  }

  async function getItems(
    search: string,
    pagination: { pageIndex: number; pageSize: number } = {
      pageIndex: 0,
      pageSize: 10,
    }
  ) {
    const { data } = await fetchValidHeadTwins({
      twinClassId,
      search,
      pagination,
    });
    return data as Twin_DETAILED[];
  }

  function renderItem({ mainAlias, name, id }: Twin_DETAILED) {
    const twinName = name ?? id;
    return mainAlias ? `${mainAlias} : ${twinName}` : twinName;
  }

  return {
    getById,
    getItems: (search) => getItems(search),
    getItemsPaginated: (search, pagination) => getItems(search, pagination),
    renderItem,
  };
}

export function useTwinHeadSelectAdapter(): SelectAdapter<Twin> {
  const { fetchValidHeadTwins } = useFetchValidHeadTwins();

  async function getById(id: string) {
    return { id } as Twin;
  }

  async function getItems(search: string, filters?: { twinClassId: string }) {
    const response = await fetchValidHeadTwins({
      search,
      twinClassId: filters?.twinClassId ?? "",
    });

    return response.data;
  }

  function renderItem(twin: Twin) {
    return formatTwinDisplay(twin);
  }

  return {
    getById,
    getItems: (search, options) => getItems(search, options as any),
    renderItem,
  };
}

export function useValidTwinsForLinkSelectAdapter({
  twinId,
  linkId,
}: {
  twinId?: string;
  linkId: string;
}): SelectAdapter<Twin_DETAILED> {
  const { fetchTwinById } = useTwinFetchByIdV2();
  const { fetchValidTwinsForLink } = useValidTwinsForLink();

  async function getById(id: string) {
    const data = await fetchTwinById(id);
    return data as Twin_DETAILED;
  }

  async function getItems(
    search: string,
    filters?: TwinSimpleFilters,
    pagination: { pageIndex: number; pageSize: number } = {
      pageIndex: 0,
      pageSize: 10,
    }
  ) {
    if (isUndefined(twinId)) return [];

    const _filters = {
      ...filters,
      nameLike: isPopulatedString(search)
        ? wrapWithPercent(search)
        : filters?.nameLike,
    };

    const { data } = await fetchValidTwinsForLink({
      twinId,
      linkId,
      pagination,
      filters: _filters,
    });
    return data;
  }

  function renderItem({ mainAlias, name, id }: Twin_DETAILED) {
    const twinName = name ?? id;
    return mainAlias ? `${mainAlias} : ${twinName}` : twinName;
  }

  return {
    getById,
    getItems: (search, options) =>
      getItems(search, options as TwinSimpleFilters),
    getItemsPaginated: (search, pagination, options) =>
      getItems(search, options as TwinSimpleFilters | undefined, pagination),
    renderItem,
  };
}
