import { ApiSettings, getApiDomainHeaders } from "@/shared/api";

export function createSystemApi(settings: ApiSettings) {
  const header = () => getApiDomainHeaders(settings);

  function dropCaches() {
    return settings.client.GET("/private/system/cache/all/evict", {
      params: { header: header() },
    });
  }

  function dropCache(cacheKey: string) {
    return settings.client.GET("/private/system/cache/{cacheKey}/evict", {
      params: { header: header(), path: { cacheKey } },
    });
  }

  function getAppInfo() {
    return settings.client.GET("/private/system/info", {
      params: { header: header() },
    });
  }

  function getCachesInfo() {
    return settings.client.GET("/private/system/cache/all/info", {
      params: { header: header() },
    });
  }

  function getMemoryInfo() {
    return settings.client.GET("/private/system/memory/all/info", {
      params: { header: header() },
    });
  }

  return { dropCaches, dropCache, getAppInfo, getCachesInfo, getMemoryInfo };
}

export type SystemApi = ReturnType<typeof createSystemApi>;
