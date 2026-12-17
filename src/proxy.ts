import { NextRequest, NextResponse } from "next/server";

import {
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

  return NextResponse.next({ request: { headers } });
}
