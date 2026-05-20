// middleware.ts
//
// Root middleware. Refreshes Supabase auth cookies and guards routes.

import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";

const PUBLIC_PATHS = ["/login", "/auth", "/api/auth"];

export async function middleware(request: NextRequest) {
  const response = await updateSession(request);
  const { pathname } = request.nextUrl;

  // When Supabase isn't configured (mock mode), don't enforce auth — the app
  // is meant to be browsable end-to-end with mock data.
  if (!SUPABASE_ENABLED) return response;

  // Public paths are always allowed.
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return response;

  // For now the guard is a soft check: only enforce on app routes once a
  // login flow exists. The Supabase user is read via getUser() inside
  // updateSession() — when a real session is required, redirect here.
  // Intentionally permissive until /login is built.
  return response;
}

export const config = {
  matcher: [
    // Run on all routes except static files + Next internals.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2)$).*)",
  ],
};
