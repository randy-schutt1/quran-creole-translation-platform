// middleware.ts
//
// Three things on every request:
//   1. Refresh Supabase cookies (if Supabase is configured) so server
//      components see fresh auth state.
//   2. Enforce the shared-password gate: anyone without the signed
//      qctp_auth cookie is redirected to /login.
//   3. Gate admin-only routes: anyone whose signed cookie role isn't
//      "a" (admin) is bounced from /admin/** to /dashboard.

import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import {
  AUTH_COOKIE_NAME,
  gateEnabled,
  verifyCookieDetailed,
} from "@/lib/auth/gate";
import { IS_DEMO } from "@/lib/demo/mode";

const PUBLIC_PATHS = ["/login", "/auth", "/api/auth"];
const ADMIN_PREFIXES = ["/admin"];

export async function middleware(request: NextRequest) {
  const response = SUPABASE_ENABLED
    ? await updateSession(request)
    : NextResponse.next({ request });

  const { pathname } = request.nextUrl;

  // Public paths bypass the gate.
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return response;

  // On the public demo there is no password to hand out and nothing the gate
  // could protect — every write is already refused. Let visitors browse, but
  // keep /admin closed: it is a wall of destructive controls that would only
  // read as broken once every button is refused.
  if (IS_DEMO) {
    const isAdminPath = ADMIN_PREFIXES.some(
      (p) => pathname === p || pathname.startsWith(p + "/"),
    );
    if (isAdminPath) {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return response;
  }

  // If the gate isn't configured (no APP_PASSWORD/ADMIN_PASSWORD), allow
  // through — mock mode for first-boot.
  if (!gateEnabled()) return response;

  // Otherwise check the signed auth cookie.
  const cookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const { ok, role } = await verifyCookieDetailed(cookie);
  if (!ok) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Admin-only sections — bounce reviewers out of /admin/**.
  const isAdminPath = ADMIN_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
  if (isAdminPath && role !== "a") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2)$).*)",
  ],
};
