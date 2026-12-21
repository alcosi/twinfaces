import { useCallback, useContext, useEffect, useState } from "react";

import { PrivateApiContext } from "@/shared/api";

import { SystemApi } from "../api-service";

type Loader<T> = (api: SystemApi) => Promise<{ data?: T; error?: unknown }>;

type State<T> = {
  data?: T;
  error?: unknown;
  loading: boolean;
};

/** Loads a system endpoint on mount; `reload` fetches it again. */
function useSystemQuery<T>(load: Loader<T>) {
  const api = useContext(PrivateApiContext);
  const [state, setState] = useState<State<T>>({ loading: true });

  const reload = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));

    try {
      const { data, error } = await load(api.system);

      setState(error ? { error, loading: false } : { data, loading: false });
    } catch (error) {
      setState({ error, loading: false });
    }
    // `load` is an inline arrow from the hooks below; only `api` can change.
  }, [api]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}

export function useSystemAppInfo() {
  return useSystemQuery((api) => api.getAppInfo());
}

export function useSystemCachesInfo() {
  return useSystemQuery((api) => api.getCachesInfo());
}

export function useSystemMemoryInfo() {
  return useSystemQuery((api) => api.getMemoryInfo());
}
