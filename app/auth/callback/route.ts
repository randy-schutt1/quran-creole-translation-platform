import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, SUPABASE_SCHEMA } from "@/lib/supabase/config";
import { AUTH_COOKIE_NAME, signCookie, type AuthRole } from "@/lib/auth/gate";
import { ACTOR_COOKIE_NAME, IS_ADMIN_HINT_COOKIE_NAME } from "@/lib/auth/actor";
import { SUPABASE_AUTH_ENABLED } from "@/lib/auth/supabase-auth";
import { resolveCookieTierForUser } from "@/lib/auth/tier";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!SUPABASE_AUTH_ENABLED) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const cookieStore = await cookies();
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    db: { schema: SUPABASE_SCHEMA },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        for (const c of cookiesToSet) cookieStore.set(c.name, c.value, c.options);
      },
    },
  });
  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
  }
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  // Bridge session: set the existing shared-password cookie so middleware
  // accepts the visitor, plus an actor cookie for audit attribution.
  //
  // Sign the cookie with the tier that matches the user's REAL roles.
  // Volunteers provisioned as `viewer` get "v" (read-only), so even if this
  // Supabase session later expires, the surviving gate cookie can never
  // fall back to reviewer/translator privileges.
  const tier: AuthRole = await resolveCookieTierForUser(user?.id);
  cookieStore.set(AUTH_COOKIE_NAME, await signCookie(tier), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  // UX-only hint cookie so client components can hide admin-only controls
  // without a round-trip. Never trusted server-side.
  cookieStore.set(IS_ADMIN_HINT_COOKIE_NAME, tier === "a" ? "1" : "0", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  const label =
    (user?.user_metadata?.display_name as string | undefined) ??
    user?.email ??
    "Authenticated user";
  cookieStore.set(ACTOR_COOKIE_NAME, label.slice(0, 80), {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return NextResponse.redirect(new URL("/dashboard", req.url));
}
