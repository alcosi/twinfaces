import { useCallback, useContext } from "react";

import { PrivateApiContext } from "@/shared/api";

/** Evicts one cache by its name, or all caches when no name is given. */
export function useDropCache() {
  const api = useContext(PrivateApiContext);

  const dropCache = useCallback(
    async (cacheKey?: string) => {
      const { data, error } = cacheKey
        ? await api.system.dropCache(cacheKey)
        : await api.system.dropCaches();

      if (error) throw error;

      return { data };
    },
    [api]
  );

  return { dropCache };
}
