import { PaginationState } from "@tanstack/table-core";

import { ApiSettings, getApiDomainHeaders } from "@/shared/api";

import { WorklogCreate, WorklogSort, WorklogUpdate } from "./types";

// The users behind each entry (whom it is for, who made it) and the actions
// the current user may take on it come back with the search.
const WORKLOG_RELATION_MODES = {
  lazyRelation: false,
  showWorklogMode: "DETAILED",
  showWorklog2UserMode: "DETAILED",
  showWorklogActionMode: "SHOW",
} as const;

// Lets date-based saved searches resolve "today" in the user's own zone.
function getClientTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function createWorklogApi(settings: ApiSettings) {
  // Search by a backend-configured worklog search. `params` is the search
  // context exactly as the widget config delivers it; `narrow` only cuts the
  // result further.
  function searchConfigured({
    searchId,
    params,
    sorts,
    pagination,
  }: {
    searchId: string;
    params?: Record<string, string>;
    sorts?: WorklogSort[];
    pagination: PaginationState;
  }) {
    return settings.client.POST("/private/worklog/search/{searchId}/v1", {
      params: {
        header: {
          ...getApiDomainHeaders(settings),
          TimeZone: getClientTimeZone(),
        },
        path: { searchId },
        query: {
          ...WORKLOG_RELATION_MODES,
          offset: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
        },
      },
      body: { params, sorts },
    });
  }

  function create(worklogs: WorklogCreate[]) {
    return settings.client.POST("/private/worklog/v1", {
      params: { header: getApiDomainHeaders(settings) },
      body: { worklogs },
    });
  }

  function update(worklogs: WorklogUpdate[]) {
    return settings.client.PUT("/private/worklog/v1", {
      params: { header: getApiDomainHeaders(settings) },
      body: { worklogs },
    });
  }

  function remove(worklogIdList: string[]) {
    return settings.client.POST("/private/worklog/delete/v1", {
      params: { header: getApiDomainHeaders(settings) },
      body: { worklogIdList },
    });
  }

  return { searchConfigured, create, update, remove };
}

export type WorklogApi = ReturnType<typeof createWorklogApi>;
