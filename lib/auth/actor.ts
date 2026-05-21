// lib/auth/actor.ts
//
// Lightweight "who is this user" mechanism for audit attribution while the
// app still uses the shared-password gate. The user types a display name on
// the login page; we store it in a non-HttpOnly cookie so audit writes and
// the header chip can read it.

import "server-only";
import { cookies } from "next/headers";

export const ACTOR_COOKIE_NAME = "qhct.actor";

export async function getActorLabel(): Promise<string | null> {
  try {
    const c = await cookies();
    const v = c.get(ACTOR_COOKIE_NAME)?.value?.trim();
    return v ? v.slice(0, 80) : null;
  } catch {
    return null;
  }
}
