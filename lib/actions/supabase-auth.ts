"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, SUPABASE_SCHEMA } from "@/lib/supabase/config";
import { SUPABASE_AUTH_ENABLED } from "@/lib/auth/supabase-auth";
import { AUTH_COOKIE_NAME, signCookie } from "@/lib/auth/gate";
import { ACTOR_COOKIE_NAME } from "@/lib/auth/actor";

interface MagicLinkResult {
  ok: boolean;
  message: string;
}

function buildServerClient() {
  const cookieStore = cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    db: { schema: SUPABASE_SCHEMA },
    cookies: {
      async getAll() {
        return (await cookieStore).getAll();
      },
      async setAll(cookiesToSet) {
        const store = await cookieStore;
        for (const c of cookiesToSet) store.set(c.name, c.value, c.options);
      },
    },
  });
}

export async function sendMagicLinkAction(formData: FormData): Promise<MagicLinkResult> {
  if (!SUPABASE_AUTH_ENABLED) {
    return { ok: false, message: "Supabase Auth is not enabled. Set SUPABASE_AUTH_ENABLED=1." };
  }
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { ok: false, message: "Email is required." };

  const supabase = buildServerClient();
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    "http://localhost:3017";
  const redirectTo = `${origin.startsWith("http") ? origin : `https://${origin}`}/auth/callback`;

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo },
  });
  if (error) return { ok: false, message: `Magic link failed: ${error.message}` };
  return { ok: true, message: `Magic link sent to ${email}. Check your inbox.` };
}

/**
 * Called by /auth/callback after Supabase exchanges the code for a session.
 * Bridges the Supabase session to the shared-password cookie so existing
 * middleware accepts the visitor, and stores actor label for audit.
 */
export async function bridgeSupabaseSession(displayName: string | null): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, await signCookie(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  if (displayName) {
    cookieStore.set(ACTOR_COOKIE_NAME, displayName.slice(0, 80), {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  redirect("/dashboard");
}
