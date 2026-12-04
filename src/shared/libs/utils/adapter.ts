import { SelectAdapter } from "../types";

export function createFixedSelectAdapter<T extends string>(
  items: readonly T[]
): SelectAdapter<T> {
  return {
    getById: async (id) => items.find((item) => item === id),
    getItems: async () => [...items],
    getItemKey: (item) => item,
    renderItem: (item) => item,
  };
}

type PageLoader<T> = (
  query: string,
  pagination: { pageIndex: number; pageSize: number }
) => Promise<T[]>;

/**
 * A select adapter whose options come from a backend-configured search, with
 * an unrestricted search to fall back on. The configured search is only a
 * reference: it may be gone or be of the wrong kind, and then the list keeps
 * working, just without the restriction.
 */
export function createConfiguredSelectAdapter<T>({
  configured,
  fallback,
  getById,
  getItemKey,
  renderItem,
}: {
  /** Pages of the configured search; absent when nothing is configured. */
  configured?: PageLoader<T>;
  fallback: PageLoader<T>;
  getById: (id: string) => Promise<T | undefined>;
  getItemKey: (item: T) => string;
  renderItem: (item: T) => ReturnType<SelectAdapter<T>["renderItem"]>;
}): SelectAdapter<T> {
  let degraded = !configured;

  async function load(
    query: string,
    pagination: { pageIndex: number; pageSize: number }
  ) {
    if (!degraded && configured) {
      try {
        return await configured(query, pagination);
      } catch (error) {
        degraded = true;
        console.warn(
          "Configured search failed, falling back to an unrestricted one",
          error
        );
      }
    }
    return fallback(query, pagination);
  }

  return {
    getById,
    getItems: (query) => load(query, { pageIndex: 0, pageSize: 10 }),
    getItemsPaginated: load,
    getItemKey,
    renderItem,
  };
}
