/**
 * Server-only: exchanges a refresh token for a new token pair.
 *
 * The backend rotates refresh tokens — a used one is rejected (12709) — so a
 * refresh is worth something only if its result reaches the browser cookies.
 * Callers that cannot write cookies must not refresh (see `/api/auth/refresh`).
 *
 * Results are kept for a while by the refresh token they were obtained with:
 * requests that still carry the old cookies (sent before the new ones landed)
 * get the same new pair instead of a second, failing refresh. The store lives
 * on `globalThis`, so the proxy route, the refresh route and server actions
 * share it.
 */

export type AuthTokens = {
  accessToken: string;
  refreshToken?: string;
};

export const AUTH_TOKEN_COOKIE = "authToken";
export const REFRESH_TOKEN_COOKIE = "refreshToken";
export const DOMAIN_ID_COOKIE = "domainId";

/**
 * Marks a refresh just done by `/api/auth/refresh`: if the page we return to
 * still gets 401, the session is really gone — go to login, don't loop.
 */
export const AUTH_REFRESHED_COOKIE = "authRefreshed";
export const AUTH_REFRESHED_MAX_AGE_S = 15;

/** Same shape as the login cookies (`setAuthUser`): dev-kit reads `authToken`. */
export const AUTH_COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};

const RESOLVED_TTL_MS = 2 * 60_000;

const API_BASE = (
  process.env.TWINS_API_URL ||
  process.env.NEXT_PUBLIC_TWINS_API_URL ||
  ""
).replace(/\/+$/, "");

const REFRESH_PATH = (
  process.env.TWINS_REFRESH_PATH || "/auth/refresh/v2"
).replace(/^\/?/, "/");

type Store = {
  resolved: Map<
    string,
    { tokens: AuthTokens; obtainedAt: number; expiresAt: number }
  >;
  inflight: Map<string, Promise<RefreshResult>>;
  /** When each refresh token we obtained was issued (for `isIssuedAfter`). */
  issued: Map<string, number>;
};

const STORE_KEY = Symbol.for("twinfaces.tokenRefresh");

function store(): Store {
  const g = globalThis as typeof globalThis & { [STORE_KEY]?: Store };
  g[STORE_KEY] ??= {
    resolved: new Map(),
    inflight: new Map(),
    issued: new Map(),
  };
  g[STORE_KEY].issued ??= new Map();
  return g[STORE_KEY];
}

type RefreshedEntry = { tokens: AuthTokens; obtainedAt: number };

/**
 * The newest pair known for this refresh token: follows the rotation chain
 * (old → new → newer), so a request carrying cookies several refreshes old
 * gets the current pair — never an intermediate one that was rotated away
 * (handing that to the browser would roll its cookies back).
 */
function getLatestEntry(refreshToken: string): RefreshedEntry | null {
  const { resolved } = store();
  let latest: RefreshedEntry | null = null;
  let token: string | undefined = refreshToken;
  const seen = new Set<string>();

  while (token && !seen.has(token)) {
    seen.add(token);
    const entry = resolved.get(token);
    if (!entry) break;
    if (Date.now() > entry.expiresAt) {
      resolved.delete(token);
      break;
    }
    latest = entry;
    token = entry.tokens.refreshToken;
  }

  return latest;
}

export function getRefreshedTokens(refreshToken: string): AuthTokens | null {
  return getLatestEntry(refreshToken)?.tokens ?? null;
}

/**
 * What the caller knows about the 401 that triggered the refresh:
 * - `accessToken` — the exact token rejected (proxy, server actions);
 * - `at` — when it happened (`/api/auth/refresh`, which only gets there by a
 *   redirect and can't know the token).
 * A known newer pair is returned as is unless it is the one rejected:
 * concurrent 401s from the same page then share one refresh.
 */
/**
 * Whether this refresh token came from a refresh done after `at`: cookies
 * carrying it are newer than the 401 at `at`, nothing to refresh.
 */
export function isIssuedAfter(refreshToken: string, at: number): boolean {
  const issuedAt = store().issued.get(refreshToken);
  return issuedAt !== undefined && issuedAt > at;
}

export type RejectedAuth = { accessToken?: string | null; at?: number };

function wasRejected(entry: RefreshedEntry, rejected?: RejectedAuth): boolean {
  if (!rejected) return false;
  if (rejected.accessToken) {
    return rejected.accessToken === entry.tokens.accessToken;
  }
  // The 401 came after this pair was obtained → it was sent with this pair.
  return rejected.at !== undefined && entry.obtainedAt <= rejected.at;
}

/**
 * `rejected` — the backend refused the refresh token (expired, already used):
 * the session is over. `unavailable` — rate limit (429), 5xx, network: the
 * session may be fine, the user should retry, not be logged out.
 */
export type RefreshResult =
  | { ok: true; tokens: AuthTokens }
  | { ok: false; reason: "rejected" | "unavailable" };

/** Shorthand for callers that only need the tokens. */
export async function refreshAuthTokens(
  refreshToken: string,
  domainId?: string,
  rejected?: RejectedAuth
): Promise<AuthTokens | null> {
  const result = await refreshAuthTokensResult(
    refreshToken,
    domainId,
    rejected
  );
  return result.ok ? result.tokens : null;
}

/**
 * Refreshes once per refresh token: concurrent and repeated calls with the
 * same token share one backend call and its result.
 */
export function refreshAuthTokensResult(
  refreshToken: string,
  domainId?: string,
  rejected?: RejectedAuth
): Promise<RefreshResult> {
  const latest = getLatestEntry(refreshToken);
  if (latest) {
    if (!wasRejected(latest, rejected) || !latest.tokens.refreshToken) {
      return Promise.resolve({ ok: true, tokens: latest.tokens });
    }
    // The newest pair itself was rejected: refresh on from it.
    refreshToken = latest.tokens.refreshToken;
  }

  const { inflight, resolved } = store();
  const running = inflight.get(refreshToken);
  if (running) return running;

  const promise = (async (): Promise<RefreshResult> => {
    const headers: Record<string, string> = {
      "content-type": "application/json",
      Channel: "WEB",
    };
    if (domainId) headers["DomainId"] = domainId;

    try {
      const res = await fetch(`${API_BASE}${REFRESH_PATH}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });

      if (!res.ok) {
        const details = await res.text().catch(() => "");
        console.warn("[auth] refresh rejected:", res.status, details);
        const rejected = [400, 401, 403].includes(res.status);
        return { ok: false, reason: rejected ? "rejected" : "unavailable" };
      }

      const data = await res.json();
      const auth = data?.authData ?? data;
      const accessToken: string | undefined =
        auth?.auth_token ?? auth?.accessToken;

      if (!accessToken) {
        console.warn("[auth] refresh returned no auth_token");
        return { ok: false, reason: "unavailable" };
      }

      const tokens: AuthTokens = {
        accessToken,
        refreshToken: auth?.refresh_token ?? auth?.refreshToken,
      };

      const now = Date.now();
      resolved.set(refreshToken, {
        tokens,
        obtainedAt: now,
        expiresAt: now + RESOLVED_TTL_MS,
      });
      if (tokens.refreshToken) {
        const { issued } = store();
        issued.set(tokens.refreshToken, now);
        for (const [token, at] of issued) {
          if (at + RESOLVED_TTL_MS < now) issued.delete(token);
        }
      }

      return { ok: true, tokens };
    } catch (error) {
      console.warn("[auth] refresh failed:", error);
      return { ok: false, reason: "unavailable" };
    }
  })();

  inflight.set(refreshToken, promise);
  promise.finally(() => inflight.delete(refreshToken));

  return promise;
}
