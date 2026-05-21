"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, passwordMatches, signCookie } from "@/lib/auth/gate";
import { ACTOR_COOKIE_NAME } from "@/lib/auth/actor";

export async function loginAction(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("displayName") ?? "").trim();
  if (!passwordMatches(password)) {
    redirect("/login?error=1");
  }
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
      httpOnly: false, // readable in the client header chip
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  redirect("/dashboard");
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
  cookieStore.delete(ACTOR_COOKIE_NAME);
  redirect("/login");
}
