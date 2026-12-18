import { redirect } from "next/navigation";

import { EXPIRED_SESSION_TAG } from "@/shared/api";
import { AUTH_REFRESH_ROUTE, PAGE_URL_HEADER } from "@/shared/config/constants";
import { isUnauthorizedError } from "@/shared/libs";

export function withRedirectOnUnauthorized<T>(
  fn: () => Promise<T>
): () => Promise<T> {
  return async function wrappedFn(): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (isUnauthorizedError(error)) {
        redirect(await unauthorizedRedirectUrl());
      }
      throw error;
    }
  };
}

/**
 * 401 on the server means an expired auth token. Server-side calls can't
 * store refreshed cookies, so go through the refresh route, which does and
 * then returns to this page. Straight to login when there is nothing to
 * refresh with, or a refresh was just done and did not help.
 */
async function unauthorizedRedirectUrl(): Promise<string> {
  const loginUrl = `/?reason=${EXPIRED_SESSION_TAG}`;

  // Loaded lazily: `next/headers` is server-only.
  const { cookies, headers } = await import("next/headers");
  const { AUTH_REFRESHED_COOKIE, REFRESH_TOKEN_COOKIE } = await import(
    "@/shared/api/server/token-refresh"
  );

  const store = await cookies();
  const pageUrl = (await headers()).get(PAGE_URL_HEADER) ?? "/";

  if (!store.has(REFRESH_TOKEN_COOKIE) || store.has(AUTH_REFRESHED_COOKIE)) {
    console.info(
      `[auth] 401 on ${pageUrl} → login (${store.has(REFRESH_TOKEN_COOKIE) ? "already refreshed" : "no refresh token"})`
    );
    return loginUrl;
  }

  console.info(`[auth] 401 on ${pageUrl} → refreshing tokens`);

  // `at`: lets the refresh route tell this 401 from a pair obtained after it
  // (concurrent renders of one page must share one refresh).
  const query = new URLSearchParams({
    returnTo: pageUrl,
    at: String(Date.now()),
  });

  return `${AUTH_REFRESH_ROUTE}?${query}`;
}
