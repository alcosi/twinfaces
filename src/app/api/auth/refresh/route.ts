import { NextRequest, NextResponse } from "next/server";

import { EXPIRED_SESSION_TAG } from "@/shared/api/client/client";
import {
  AUTH_COOKIE_OPTIONS,
  AUTH_REFRESHED_COOKIE,
  AUTH_REFRESHED_MAX_AGE_S,
  AUTH_TOKEN_COOKIE,
  DOMAIN_ID_COOKIE,
  REFRESH_TOKEN_COOKIE,
  isIssuedAfter,
  refreshAuthTokensResult,
} from "@/shared/api/server/token-refresh";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * A server render got 401 (expired auth token). Server-side calls can't put
 * cookies into the browser, so the refresh happens here, in a response the
 * browser does receive, then the user goes back to the page.
 */
export async function GET(req: NextRequest) {
  const returnTo = sanitizeReturnTo(req.nextUrl.searchParams.get("returnTo"));
  const refresh = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const at = rejectedAt(req);

  // The browser already holds a pair obtained after this 401 (a repeated or
  // late trip to this URL): nothing to refresh, just go back.
  if (refresh && at !== undefined && isIssuedAfter(refresh, at)) {
    console.info(
      `[auth] /api/auth/refresh → cookies already fresh, returnTo=${returnTo}`
    );
    return hardNavigate(returnTo);
  }

  // No loop guard here: a duplicate trip (prefetch + navigation) with the old
  // refresh token gets the same new pair from the refresh cache. The guard
  // is in `withRedirectOnUnauthorized` (401 again right after a refresh).
  const result = refresh
    ? await refreshAuthTokensResult(
        refresh,
        req.cookies.get(DOMAIN_ID_COOKIE)?.value,
        { at }
      )
    : ({ ok: false, reason: "rejected" } as const);

  console.info(
    `[auth] /api/auth/refresh → ${result.ok ? "refreshed" : result.reason}, returnTo=${returnTo}`
  );

  // Backend busy (rate limit, 5xx): the session may be alive — don't log out
  // and don't bounce back to the page (that would hit the backend again).
  if (!result.ok && result.reason === "unavailable") {
    return new NextResponse(unavailablePage(returnTo), {
      status: 503,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }

  if (!result.ok) {
    return hardNavigate(`/?reason=${EXPIRED_SESSION_TAG}`);
  }

  const { tokens } = result;
  const res = hardNavigate(returnTo);

  res.cookies.set(AUTH_TOKEN_COOKIE, tokens.accessToken, AUTH_COOKIE_OPTIONS);
  if (tokens.refreshToken) {
    res.cookies.set(
      REFRESH_TOKEN_COOKIE,
      tokens.refreshToken,
      AUTH_COOKIE_OPTIONS
    );
  }
  res.cookies.set(AUTH_REFRESHED_COOKIE, "1", {
    ...AUTH_COOKIE_OPTIONS,
    maxAge: AUTH_REFRESHED_MAX_AGE_S,
  });

  return res;
}

/**
 * Leaves through a full page load, never a redirect: this route is reached by
 * a redirect inside a client-side navigation, and the client router keeps
 * that redirect cached (prefetches made with the expired token included).
 * A 307 back to the page would replay the cached redirect and loop; an HTML
 * response makes Next fall back to a document load, which starts with an
 * empty router cache.
 */
function hardNavigate(url: string): NextResponse {
  const target = JSON.stringify(url).replace(/</g, "\\u003c");
  const href = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

  return new NextResponse(
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0;url=${href}">
  <script>location.replace(${target});</script>
</head>
<body></body>
</html>`,
    {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    }
  );
}

/** When the page got its 401 (`withRedirectOnUnauthorized` passes `at`). */
function rejectedAt(req: NextRequest): number | undefined {
  const at = Number(req.nextUrl.searchParams.get("at"));
  return Number.isFinite(at) && at > 0 ? at : undefined;
}

/** Same-origin paths only: no open redirect through `returnTo`. */
function sanitizeReturnTo(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.startsWith("/api/")) return "/";
  return value;
}

function unavailablePage(returnTo: string): string {
  const href = returnTo.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Service temporarily unavailable</title></head>
<body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0">
  <main style="text-align:center">
    <h1 style="font-size:20px">Service is temporarily unavailable</h1>
    <p>Your session is still active. Please try again in a few seconds.</p>
    <p><a href="${href}">Try again</a></p>
  </main>
</body>
</html>`;
}
