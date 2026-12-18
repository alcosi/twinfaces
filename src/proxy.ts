import { NextRequest, NextResponse } from "next/server";

import {
  PAGE_URL_HEADER,
  PLATFORM_AREA_HEADER,
  isAdminAreaPath,
} from "@/shared/config/constants";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // `/api/*` requests keep the area their caller sent (see `apiFromRequest`).
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  // Page renders and server actions: the area is the page's own, never the
  // client's word for it. Server-side API calls forward it to `/api/proxy`.
  const headers = new Headers(req.headers);
  headers.set(
    PLATFORM_AREA_HEADER,
    isAdminAreaPath(pathname) ? "admin" : "user"
  );

  // Where to come back after a token refresh (minus Next's RSC cache-buster).
  const search = new URLSearchParams(req.nextUrl.search);
  search.delete("_rsc");
  const query = search.toString();
  headers.set(PAGE_URL_HEADER, query ? `${pathname}?${query}` : pathname);

  return NextResponse.next({ request: { headers } });
}
