// Arriving from the book platform with its ticket.
import { type NextRequest, NextResponse } from "next/server";
import { recordAudit } from "@/lib/audit";
import { ACTOR_COOKIE_NAME, IS_ADMIN_HINT_COOKIE_NAME } from "@/lib/auth/actor";
import { BOOKS_SSO_URL, booksSignInEnabled } from "@/lib/auth/books";
import {
  AUTH_COOKIE_NAME,
  BOOKS_PERSON_COOKIE_NAME,
  hasAtLeast,
  roleFromBooks,
  signBooksPerson,
  signCookie,
  verifyCookieDetailed,
} from "@/lib/auth/gate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Shorter than a password sign-in: someone removed on the book platform is out here within a week. */
const SEVEN_DAYS = 7 * 24 * 60 * 60;

export async function GET(req: NextRequest) {
  const go = (to: string) =>
    NextResponse.redirect(new URL(to, req.url), { headers: { "Cache-Control": "no-store" } });
  const ticket = req.nextUrl.searchParams.get("ticket") ?? "";
  if (!booksSignInEnabled() || !/^[0-9a-f]{64}$/.test(ticket)) return go("/login?checked=1");

  const answer = await fetch(BOOKS_SSO_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ redeem: ticket }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!answer?.ok) return go("/login?checked=1&error=books");
  const person = (await answer.json()) as { person: string; name: string; role: string; can_approve: boolean };
  const role = roleFromBooks(person);

  // Already signed in here with at least the same rights: leave that session alone.
  const current = await verifyCookieDetailed(req.cookies.get(AUTH_COOKIE_NAME)?.value);
  if (current.ok && hasAtLeast(current.role, role)) return go("/dashboard");

  const res = go("/dashboard");
  const base = {
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SEVEN_DAYS,
  };
  res.cookies.set(AUTH_COOKIE_NAME, await signCookie(role, SEVEN_DAYS * 1000), { ...base, httpOnly: true });
  res.cookies.set(BOOKS_PERSON_COOKIE_NAME, await signBooksPerson(person.person), { ...base, httpOnly: true });
  res.cookies.set(ACTOR_COOKIE_NAME, person.name.slice(0, 80), { ...base, httpOnly: false });
  res.cookies.set(IS_ADMIN_HINT_COOKIE_NAME, role === "a" ? "1" : "0", { ...base, httpOnly: false });
  await recordAudit({
    actorId: null,
    action: "signed_in",
    objectType: "auth",
    metadata: {
      person: person.name,
      role: role === "a" ? "admin" : role === "c" ? "volunteer" : "reviewer",
      via: "books_platform",
    },
    ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
    userAgent: req.headers.get("user-agent"),
  });
  return res;
}
