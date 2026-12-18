import { NextRequest, NextResponse } from "next/server";

import {
  AUTH_COOKIE_OPTIONS,
  AUTH_TOKEN_COOKIE,
  DOMAIN_ID_COOKIE,
  REFRESH_TOKEN_COOKIE,
  getRefreshedTokens,
  refreshAuthTokens,
} from "@/shared/api/server/token-refresh";
import {
  ADMIN_AREA_HEADER,
  PLATFORM_AREA_HEADER,
  SERVER_CALL_HEADER,
  isAdminAreaPath,
} from "@/shared/config/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API_BASE = (
  process.env.TWINS_API_URL ||
  process.env.NEXT_PUBLIC_TWINS_API_URL ||
  ""
).replace(/\/+$/, "");

console.log("🔧 API_BASE =", API_BASE);

const PUBLIC_ENDPOINTS = ["/public/", "/auth/signup"] as const;

function isPublicEndpoint(path: string) {
  const result = PUBLIC_ENDPOINTS.some((p) => path.includes(p));
  console.log("🌐 isPublicEndpoint(", path, ") =", result);
  return result;
}

/**
 * Whether the call comes from the admin area. Server-side calls carry the
 * page's area in `PLATFORM_AREA_HEADER` (see `apiFromRequest`); browser calls
 * are attributed by their `Referer`, the page that made them.
 */
function isAdminAreaRequest(req: NextRequest): boolean {
  const area = req.headers.get(PLATFORM_AREA_HEADER);
  if (area) return area === "admin";

  const referer = req.headers.get("referer");
  if (!referer) return false;

  try {
    return isAdminAreaPath(new URL(referer).pathname);
  } catch {
    return false;
  }
}

function sanitizeHeaders(req: NextRequest, access?: string | null) {
  console.log("🧹 sanitizeHeaders START access=", access);

  const h = new Headers(req.headers);
  const path = req.nextUrl.pathname;

  const isPublic = isPublicEndpoint(path);

  console.log("🧹 sanitizeHeaders original headers =", Object.fromEntries(h));

  h.delete("host");
  h.delete("content-length");
  h.delete("accept-encoding");
  h.set("accept-encoding", "identity");

  h.delete("transfer-encoding");

  if (isPublic) {
    console.log("🧹 sanitizeHeaders PUBLIC endpoint — removing auth headers");

    [
      "authorization",
      "authtoken",
      "AuthToken",
      "DomainId",
      "domainid",
      "cookie",
      "Cookie",
    ].forEach((k) => h.delete(k));

    h.set("Channel", "WEB");

    console.log("🧹 sanitizeHeaders PUBLIC result =", Object.fromEntries(h));
    return h;
  }

  if (access) {
    h.set("Authorization", `Bearer ${access}`);
    h.set("AuthToken", access);
  }

  const rawDid = h.get("DomainId") ?? h.get("domainid");
  const needsFix =
    !rawDid || rawDid === "null" || rawDid === "undefined" || rawDid === "";

  console.log(
    "🧹 sanitizeHeaders DomainId raw =",
    rawDid,
    " needsFix=",
    needsFix
  );

  if (needsFix) {
    h.delete("DomainId");
    h.delete("domainid");
    const did = req.cookies.get("domainId")?.value;
    console.log("🧹 setting DomainId from cookie =", did);
    if (did) h.set("DomainId", did);
  }

  if (!h.has("Channel")) h.set("Channel", "WEB");

  h.delete(PLATFORM_AREA_HEADER);
  h.delete(SERVER_CALL_HEADER);
  h.delete(ADMIN_AREA_HEADER);
  if (isAdminAreaRequest(req)) h.set(ADMIN_AREA_HEADER, "true");

  console.log("🧹 sanitizeHeaders FINAL headers =", Object.fromEntries(h));

  return h;
}

async function callBackend(
  req: NextRequest,
  access?: string | null,
  bodyBuf?: ArrayBuffer
) {
  console.log("📡 callBackend START access=", access);

  const rel = req.nextUrl.pathname.replace(/^\/api\/proxy\//, "");
  const search = req.nextUrl.search;

  const target = `${API_BASE}/${rel}${search}`;

  console.log("📡 callBackend target =", target);

  const init: RequestInit & { duplex?: "half" } = {
    method: req.method,
    headers: sanitizeHeaders(req, access),
    cache: "no-store",
    redirect: "manual",
  };

  if (!["GET", "HEAD"].includes(req.method)) {
    init.body = bodyBuf;
    init.duplex = "half";
  }

  console.log("📡 callBackend init =", init);

  try {
    const upstream = await fetch(target, init);
    console.log("📡 callBackend response status =", upstream.status);
    return { upstream, target };
  } catch (e) {
    console.log("❌ callBackend ERROR =", e);
    return { upstream: null as any, target, error: e as Error };
  }
}

function makeProxyResponse(upstream: Response, target: string) {
  console.log("📦 makeProxyResponse status =", upstream.status);

  const headers = new Headers(upstream.headers);

  [
    "content-encoding",
    "content-length",
    "transfer-encoding",
    "connection",
    "keep-alive",
  ].forEach((h) => headers.delete(h));

  const res = new NextResponse(upstream.body, {
    status: upstream.status,
    headers,
  });

  res.headers.set("x-proxy-target", target);

  console.log(
    "📦 makeProxyResponse final headers =",
    Object.fromEntries(res.headers)
  );

  return res;
}

async function handler(req: NextRequest) {
  console.log("====== 🛰  PROXY REQUEST START ======");
  console.log("➡️ req.method =", req.method);
  console.log("➡️ req.url =", req.url);

  const isPublic = isPublicEndpoint(req.nextUrl.pathname);
  console.log("➡️ isPublic =", isPublic);

  const accessCookie = req.cookies.get(AUTH_TOKEN_COOKIE)?.value ?? null;
  const refresh = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value ?? null;
  // Server-side calls (`apiFromRequest`): cookies set on this response never
  // reach the browser, so they must not spend the rotating refresh token.
  const isServerCall = req.headers.has(SERVER_CALL_HEADER);

  const bodyBuf = !["GET", "HEAD"].includes(req.method)
    ? await req.arrayBuffer()
    : undefined;

  let access = isPublic ? null : accessCookie;

  // Cookies may still be the pre-refresh ones (request sent before the new
  // ones landed): use the pair already obtained for this refresh token.
  let renewed = !isPublic && refresh ? getRefreshedTokens(refresh) : null;
  if (renewed) access = renewed.accessToken;

  let { upstream, target } = await callBackend(req, access, bodyBuf);

  if (!isPublic && !isServerCall && upstream?.status === 401 && refresh) {
    renewed = await refreshAuthTokens(
      refresh,
      req.cookies.get(DOMAIN_ID_COOKIE)?.value,
      { accessToken: access }
    );

    if (renewed) {
      ({ upstream, target } = await callBackend(
        req,
        renewed.accessToken,
        bodyBuf
      ));
    }
  }

  const res = makeProxyResponse(upstream, target);

  // Hand the new pair to the browser (server calls can't deliver it).
  if (renewed && !isServerCall) {
    res.cookies.set(
      AUTH_TOKEN_COOKIE,
      renewed.accessToken,
      AUTH_COOKIE_OPTIONS
    );
    if (renewed.refreshToken) {
      res.cookies.set(
        REFRESH_TOKEN_COOKIE,
        renewed.refreshToken,
        AUTH_COOKIE_OPTIONS
      );
    }
  }

  console.log("====== 🛰  PROXY REQUEST END ======");
  return res;
}

export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
  handler as OPTIONS,
  handler as HEAD,
};
