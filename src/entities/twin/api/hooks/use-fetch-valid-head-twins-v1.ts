import { useCallback, useContext } from "react";

import { TwinClassValidHeadQuery } from "@/entities/twin-class";
import { Twin } from "@/entities/twin/server";
import { PagedResponse, PrivateApiContext } from "@/shared/api";
import { isPopulatedString, wrapWithPercent } from "@/shared/libs";

export const useFetchValidHeadTwins = () => {
  const api = useContext(PrivateApiContext);

  const fetchValidHeadTwins = useCallback(
    async ({
      twinClassId,
      search,
      pagination,
    }: {
      twinClassId: string;
      search?: string;
      /** A page of the list; the backend's default page when absent. */
      pagination?: { pageIndex: number; pageSize: number };
    }): Promise<PagedResponse<Twin>> => {
      const _query: TwinClassValidHeadQuery = {
        lazyRelation: false,
        showTwinMode: "DETAILED",
        ...(pagination && {
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
        }),
      };

      try {
        const { data, error } = await api.twinClass.getValidHeads({
          twinClassId,
          query: _query,
          filters: {
            nameLike: isPopulatedString(search)
              ? wrapWithPercent(search)
              : undefined,
          },
        });

        if (error) {
          throw error;
        }

        if (!data) {
          throw new Error("Response has no data");
        }

        return {
          data: data.twinList ?? [],
          pagination: data.pagination ?? {},
        };
      } catch (error) {
        throw new Error(`Failed to find twin class with ID ${twinClassId}`);
      }
    },
    [api]
  );

  return { fetchValidHeadTwins };
};
