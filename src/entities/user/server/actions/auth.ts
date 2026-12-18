"use server";

import { revalidatePath } from "next/cache";
import { cookies as nextCookies, headers as nextHeaders } from "next/headers";
import { notFound } from "next/navigation";
import { Client } from "openapi-fetch";

import { isAuthUserGranted } from "@/entities/user/server";
import { Result } from "@/shared/api";
import { createTwinsClient } from "@/shared/api";
import { paths } from "@/shared/api/generated/schema";
import {
  AUTH_COOKIE_OPTIONS,
  AUTH_TOKEN_COOKIE,
  AuthTokens,
  DOMAIN_ID_COOKIE,
  REFRESH_TOKEN_COOKIE,
  refreshAuthTokens,
} from "@/shared/api/server/token-refresh";
import {
  PLATFORM_AREA_HEADER,
  SERVER_CALL_HEADER,
} from "@/shared/config/constants";
import { errorToResult, isPopulatedArray, isUndefined } from "@/shared/libs";

import { DomainUser_DETAILED } from "../../api";
import { hydrateDomainUserFromMap } from "../../libs/helpers";
import {
  EMAIL_PASSWORD_SIGN_IN_SCHEMA,
  EMAIL_PASSWORD_SIGN_UP_PAYLOAD_SCHEMA,
  EMAIL_VERIFICATION_FORM_SCHEMA,
  STUB_AUTH_FORM_SCHEMA,
} from "../libs";
import {
  AuthConfig,
  AuthLoginRs,
  AuthSignUpVerificationByEmailRs,
  AuthSignupByEmailRs,
} from "../types";

export async function apiFromRequest(): Promise<Client<paths>> {
  const h = await nextHeaders();
  const c = await nextCookies();

  const proto =
    h.get("x-forwarded-proto") ??
    (process.env.NODE_ENV === "production" ? "https" : "http");
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const origin = process.env.APP_URL ?? `${proto}://${host}`;

  const cookieValues = new Map(
    ["authToken", "refreshToken", "domainId", "userId"].flatMap((n) => {
      const v = c.get(n)?.value;
      return v ? [[n, v] as const] : [];
    })
  );
  const cookieHeader = () =>
    [...cookieValues].map(([n, v]) => `${n}=${v}`).join("; ");

  // Area of the page being rendered (stamped by `src/proxy.ts`): server-side
  // calls have no `Referer`, so `/api/proxy` learns it from this header.
  const area = h.get(PLATFORM_AREA_HEADER);

  const fetchWithCookies: typeof fetch = async (input, init) => {
    const merged = new Headers(
      input instanceof Request ? input.headers : undefined
    );
    if (init?.headers) {
      for (const [k, v] of new Headers(init.headers).entries()) {
        merged.set(k, v);
      }
    }
    if (area) merged.set(PLATFORM_AREA_HEADER, area);
    // The proxy must not refresh for us: its cookies would stop here.
    merged.set(SERVER_CALL_HEADER, "1");

    const url = input instanceof Request ? input.url : (input as any);
    const method =
      init?.method ?? (input instanceof Request ? input.method : undefined);
    // Buffered so the call can be repeated after a token refresh.
    const body =
      init?.body ??
      (input instanceof Request && input.body
        ? await input.arrayBuffer()
        : undefined);

    const send = () => {
      if (cookieValues.size > 0) merged.set("cookie", cookieHeader());
      return fetch(url, { ...init, method, body, headers: merged });
    };

    const sentAt = Date.now();
    const res = await send();
    if (res.status !== 401) return res;

    const tokens = await refreshTokensIntoCookies(c, sentAt);
    if (!tokens) return res;

    cookieValues.set(AUTH_TOKEN_COOKIE, tokens.accessToken);
    if (tokens.refreshToken) {
      cookieValues.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken);
    }

    return send();
  };

  return createTwinsClient(`${origin}/api/proxy`, fetchWithCookies);
}

/**
 * Refreshes the tokens on a 401, but only where the new cookies can be stored
 * (server actions, route handlers): the backend rotates refresh tokens, and a
 * pair that doesn't reach the browser burns the session. During a render the
 * cookies are read-only — `null`, and `withRedirectOnUnauthorized` sends the
 * browser through `/api/auth/refresh` instead.
 */
async function refreshTokensIntoCookies(
  store: Awaited<ReturnType<typeof nextCookies>>,
  rejectedAt: number
): Promise<AuthTokens | null> {
  const refresh = store.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refresh) return null;

  try {
    // Probe: throws when cookies are read-only (Server Component render).
    store.set(REFRESH_TOKEN_COOKIE, refresh, AUTH_COOKIE_OPTIONS);
  } catch {
    return null;
  }

  const tokens = await refreshAuthTokens(
    refresh,
    store.get(DOMAIN_ID_COOKIE)?.value,
    { at: rejectedAt }
  );
  if (!tokens) return null;

  store.set(AUTH_TOKEN_COOKIE, tokens.accessToken, AUTH_COOKIE_OPTIONS);
  if (tokens.refreshToken) {
    store.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, AUTH_COOKIE_OPTIONS);
  }

  return tokens;
}

export async function fetchAuthConfig(domainId: string): Promise<AuthConfig> {
  const api = await apiFromRequest();

  const result = await api.POST("/auth/config/v1", {
    params: {
      header: {
        DomainId: domainId,
        Channel: "WEB",
      },
    },
  });

  if (result.error) {
    throw result.error;
  }

  if (isUndefined(result.data) || isUndefined(result.data.config)) {
    throw new Error("Config is not returned");
  }

  return result.data.config;
}

async function stubLogin({
  userId,
  domainId,
  businessAccountId,
}: {
  userId: string;
  domainId: string;
  businessAccountId?: string;
}) {
  const api = await apiFromRequest();
  const authToken = [userId, businessAccountId].filter(Boolean).join(",");

  const { data, error } = await api.POST("/private/domain/user/search/v1", {
    params: {
      header: {
        DomainId: domainId,
        AuthToken: authToken,
        Channel: "WEB",
      },
      query: {
        lazyRelation: false,
        showDomainUser2UserMode: "DETAILED",
        showDomainUserMode: "DETAILED",
        offset: 0,
        limit: 1,
        sortAsc: false,
      },
    },
    body: {
      userIdList: [userId],
      businessAccountIdList: [],
    },
  });

  if (error) {
    throw error;
  }

  return { authToken, ...data };
}

export async function getAuthenticatedUser({
  domainId,
  authToken,
}: {
  domainId: string;
  authToken: string;
}) {
  const api = await apiFromRequest();

  const { data, error } = await api.GET("/private/domain/user/v1", {
    params: {
      header: {
        DomainId: domainId,
        AuthToken: authToken,
        Channel: "WEB",
      },
      query: {
        lazyRelation: false,
        showDomainUser2UserMode: "DETAILED",
        showDomainUserMode: "DETAILED",
      },
    },
  });

  if (error) {
    throw error;
  }

  if (isUndefined(data)) {
    throw new Error("Domain user is not returned");
  }

  return hydrateDomainUserFromMap(
    data.user as DomainUser_DETAILED,
    data.relatedObjects
  );
}

export async function stubLoginFormAction(_: unknown, formData: FormData) {
  const { userId, domainId, businessAccountId } = STUB_AUTH_FORM_SCHEMA.parse({
    userId: formData.get("userId"),
    domainId: formData.get("domainId"),
    businessAccountId: formData.get("businessAccountId"),
  });

  const { authToken, users, relatedObjects } = await stubLogin({
    userId,
    domainId,
    businessAccountId,
  });

  const index = users?.findIndex((user) => user.userId === userId) ?? -1;
  if (isPopulatedArray(users) && index !== -1) {
    const hydratedDomainUser = hydrateDomainUserFromMap(
      users[index]!,
      relatedObjects
    );

    revalidatePath("/");
    return {
      domainUser: hydratedDomainUser,
      authToken,
      domainId,
    };
  }
}

export async function loginAuthAction(
  _: unknown,
  formData: FormData
): Promise<Result<AuthLoginRs>> {
  try {
    const { domainId, username, password } =
      EMAIL_PASSWORD_SIGN_IN_SCHEMA.parse({
        domainId: formData.get("domainId"),
        username: formData.get("username"),
        password: formData.get("password"),
      });
    console.log("🚀 ~ loginAuthAction ~ domainId:", domainId);
    const api = await apiFromRequest();

    const { data, error } = await api.POST("/auth/login/v1", {
      body: { username, password },
      params: { header: { DomainId: domainId, Channel: "WEB" } },
    });
    console.log("🚀 ~ loginAuthAction ~ error:", error);
    console.log("🚀 ~ loginAuthAction ~ data:", data);

    if (error) {
      return errorToResult(error);
    }

    if (isUndefined(data)) {
      return errorToResult(new Error("Empty response"));
    }

    return { ok: true, data };
  } catch (error) {
    return errorToResult(error);
  }
}

export async function signUpAuthAction(
  _: unknown,
  formData: FormData
): Promise<Result<AuthSignupByEmailRs>> {
  const api = await apiFromRequest();

  try {
    const { domainId, firstName, lastName, email, password } =
      EMAIL_PASSWORD_SIGN_UP_PAYLOAD_SCHEMA.parse({
        domainId: formData.get("domainId"),
        firstName: formData.get("firstName"),
        lastName: formData.get("lastName"),
        email: formData.get("email"),
        password: formData.get("password"),
      });

    const { data, error } = await api.POST(
      "/auth/signup_by_email/initiate/v1",
      {
        body: { firstName, lastName, email, password },
        params: { header: { DomainId: domainId, Channel: "WEB" } },
      }
    );

    if (error) {
      return errorToResult(error);
    }

    if (isUndefined(data)) {
      return errorToResult(new Error("Empty response"));
    }

    return { ok: true, data };
  } catch (error) {
    return errorToResult(error);
  }
}

export async function verifyEmailAction(
  _: unknown,
  formData: FormData
): Promise<Result<AuthSignUpVerificationByEmailRs>> {
  const api = await apiFromRequest();

  const { domainId, verificationToken } = EMAIL_VERIFICATION_FORM_SCHEMA.parse({
    domainId: formData.get("domainId"),
    verificationToken: formData.get("verificationToken"),
  });

  try {
    const { data, error } = await api.POST("/auth/signup_by_email/confirm/v1", {
      params: {
        header: {
          DomainId: domainId,
          Channel: "WEB",
        },
        query: {
          verificationToken,
        },
      },
    });

    if (error) {
      return errorToResult(error);
    }

    if (isUndefined(data)) {
      return errorToResult(error);
    }

    return { ok: true, data };
  } catch (error) {
    return errorToResult(error);
  }
}

/**
 * Throws a 404 if the current user lacks any of the given permission IDs.
 */
export async function requirePermissionsOr404(permissionIds: string[]) {
  for (const permission of permissionIds) {
    const allowed = await isAuthUserGranted({
      permission,
    });
    if (!allowed) {
      notFound();
    }
  }
}
