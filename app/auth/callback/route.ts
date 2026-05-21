import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, SUPABASE_SCHEMA } from "@/lib/supabase/config";
import { AUTH_COOKIE_NAME, signCookie } from "@/lib/auth/gate";
import { ACTOR_COOKIE_NAME } from "@/lib/auth/actor";
import { SUPABASE_AUTH_ENABLED } from "@/lib/auth/supabase-auth";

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
  cookieStore.set(AUTH_COOKIE_NAME, await signCookie(), {
    httpOnly: true,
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
