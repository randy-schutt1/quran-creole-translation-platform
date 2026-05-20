// middleware.ts
//
// Two things on every request:
//   1. Refresh Supabase cookies (if Supabase is configured) so server
//      components see fresh auth state.
//   2. Enforce the shared-password gate: anyone without the signed
//      qctp_auth cookie is redirected to /login.

import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { AUTH_COOKIE_NAME, gateEnabled, verifyCookie } from "@/lib/auth/gate";

const PUBLIC_PATHS = ["/login", "/auth", "/api/auth"];

export async function middleware(request: NextRequest) {
  const response = SUPABASE_ENABLED
    ? await updateSession(request)
    : NextResponse.next({ request });

  const { pathname } = request.nextUrl;

  // Public paths bypass the gate.
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return response;

  // If the gate isn't configured (no APP_PASSWORD), allow through — mock mode.
  if (!gateEnabled()) return response;

  // Otherwise check the signed auth cookie.
  const cookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const ok = await verifyCookie(cookie);
  if (!ok) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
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
