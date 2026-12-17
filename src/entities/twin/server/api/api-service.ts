import { getAuthHeaders } from "@/entities/face";
import { apiFromRequest } from "@/entities/user/server";
import { RelatedObjects, toApiError } from "@/shared/api";
import { isUndefined } from "@/shared/libs";

import { hydrateTwinFromMap } from "../libs";
import {
  Twin,
  TwinAttachmentCreateRq,
  TwinViewQuery,
  Twin_HYDRATED,
} from "./types";

type TwinRequestHeader = {
  DomainId: string;
  AuthToken: string;
  Channel: "WEB";
};

type TwinViewRs = {
  twin?: Twin;
  relatedObjects?: RelatedObjects;
};

function hydrateTwinViewRs<T extends Twin_HYDRATED>(
  data: TwinViewRs | undefined
): { twin: T; relatedObjects: RelatedObjects } {
  if (!data) {
    throw new Error("Response has no data");
  }

  if (isUndefined(data.twin)) {
    throw new Error("Invalid response data while fetching twin");
  }

  const relatedObjects = data.relatedObjects ?? {};

  const hydratedTwin = data.relatedObjects
    ? hydrateTwinFromMap<T>(data.twin, relatedObjects)
    : (data.twin as T);

  return {
    twin: hydratedTwin,
    relatedObjects,
  };
}

export async function fetchTwinById<T extends Twin_HYDRATED>(
  twinId: string,
  options: {
    header: TwinRequestHeader;
    query?: TwinViewQuery;
  }
): Promise<{ twin: T; relatedObjects: RelatedObjects }> {
  const api = await apiFromRequest();

  const { data, error, response } = await api.GET("/private/twin/{twinId}/v2", {
    params: {
      header: options.header,
      path: { twinId },
      query: {
        lazyRelation: false,
        ...options.query,
      },
    },
  });

  // The server client has no error middleware: normalize here, so an unknown
  // id surfaces as NotFoundError (→ 404 page) instead of a generic error.
  if (error) {
    throw toApiError({ httpStatus: response.status, payload: error });
  }

  return hydrateTwinViewRs<T>(data as TwinViewRs | undefined);
}

/** Unknown alias → TWIN_ALIAS_UNKNOWN, thrown as `NotFoundError`. */
export async function fetchTwinByAlias<T extends Twin_HYDRATED>(
  twinAlias: string,
  options: {
    header: TwinRequestHeader;
    query?: TwinViewQuery;
  }
): Promise<{ twin: T; relatedObjects: RelatedObjects }> {
  const api = await apiFromRequest();

  const { data, error, response } = await api.GET(
    "/private/twin_by_alias/{twinAlias}/v2",
    {
      params: {
        header: options.header,
        path: { twinAlias },
        query: {
          lazyRelation: false,
          ...options.query,
        },
      },
    }
  );

  // TWIN_ALIAS_UNKNOWN (10801) comes as HTTP 400 — normalized to NotFoundError.
  if (error) {
    throw toApiError({ httpStatus: response.status, payload: error });
  }

  return hydrateTwinViewRs<T>(data as TwinViewRs | undefined);
}

export async function uploadTwinAttachment(
  twinId: string,
  file: File,
  options: {
    imagesTwinClassFieldId?: string;
  }
) {
  const header = await getAuthHeaders();
  const api = await apiFromRequest();

  const formData = new FormData();

  formData.append("file", file, file.name);

  const payload = {
    attachments: [
      {
        storageLink: "multipart://file",
        title: file.name,
        size: file.size,
        description: "User uploaded image",
        twinClassFieldId: options.imagesTwinClassFieldId,
      },
    ],
  };

  formData.append("request", JSON.stringify(payload));

  const { data, error } = await api.POST(
    "/private/twin/{twinId}/attachment/v1",
    {
      params: {
        header,
        path: { twinId },
      },
      body: formData as TwinAttachmentCreateRq,
    }
  );

  if (error) {
    throw new Error("Upload twin attachment is failed!");
  }

  return data;
}

export async function updateTwinClassById(
  twinId: string,
  options: {
    header: {
      DomainId: string;
      AuthToken: string;
      Channel: "WEB";
    };
    newTwinClassId: string;
  }
) {
  const api = await apiFromRequest();

  const { data, error } = await api.PUT(
    "/private/twin/{twinId}/class_change/v1",
    {
      params: {
        header: options.header,
        path: { twinId },
      },
      body: { newTwinClassId: options.newTwinClassId },
    }
  );

  if (error) {
    throw new Error("Changing twin-class has failed!");
  }

  return data;
}
