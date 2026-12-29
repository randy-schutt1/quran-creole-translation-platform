"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, BOOKS_PERSON_COOKIE_NAME, rolePasswordMatches, signBooksTicket, signCookie } from "@/lib/auth/gate";
import { BOOKS_URL, booksSignInEnabled } from "@/lib/auth/books";
import {
  ACTOR_COOKIE_NAME,
  IS_ADMIN_HINT_COOKIE_NAME,
} from "@/lib/auth/actor";
import { recordAudit } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

async function captureRequestMeta() {
  // headers() throws outside a request scope; tolerate that.
  try {
    const h = await headers();
    const fwd = h.get("x-forwarded-for") ?? "";
    const ipAddress = fwd.split(",")[0]?.trim() || h.get("x-real-ip") || null;
    const userAgent = h.get("user-agent") ?? null;
    return { ipAddress, userAgent };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

export async function loginAction(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("displayName") ?? "").trim();

  // They came from the book platform and want to go back there signed in.
  const toBooks = formData.get("to") === "books";

  // Throttle guessing on the shared password: 10 attempts per IP per
  // 15 minutes. Successful logins also consume a slot, which is fine —
  // a real user signs in once.
  const meta0 = await captureRequestMeta();
  const rl = checkRateLimit(`login:${meta0.ipAddress ?? "anon"}`, 10, 900);
  if (!rl.ok) {
    await recordAudit({
      actorId: null,
      action: "signin_rate_limited",
      objectType: "auth",
      metadata: { actor_label: displayName || null, retryAfterSec: rl.retryAfterSec },
      ipAddress: meta0.ipAddress,
      userAgent: meta0.userAgent,
    });
    redirect(`/login?error=rate${toBooks ? "&to=books" : ""}`);
  }

  const role = rolePasswordMatches(password);

  if (!role) {
    // Record failed sign-in attempt for the audit log (so we know if
    // someone is brute-forcing the gate).
    const meta = await captureRequestMeta();
    await recordAudit({
      actorId: null,
      action: "signin_failed",
      objectType: "auth",
      metadata: {
        actor_label: displayName || null,
        reason: "bad_password",
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
    redirect(`/login?error=1${toBooks ? "&to=books" : ""}`);
  }

  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, await signCookie(role), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
  // The name typed here decides who this is, not an earlier visit from the book platform.
  cookieStore.delete(BOOKS_PERSON_COOKIE_NAME);
  if (displayName) {
    cookieStore.set(ACTOR_COOKIE_NAME, displayName.slice(0, 80), {
      httpOnly: false, // readable in the client header chip
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: THIRTY_DAYS,
    });
  }
  // UX-only hint cookie so client components can hide admin-only UI
  // without a round-trip. NEVER trust this on the server — server code
  // calls isCurrentUserAdmin() which verifies the signed cookie.
  cookieStore.set(IS_ADMIN_HINT_COOKIE_NAME, role === "a" ? "1" : "0", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });

  const meta = await captureRequestMeta();
  await recordAudit({
    actorId: null,
    action: "signed_in",
    objectType: "auth",
    metadata: {
      actor_label: displayName || null,
      role: role === "a" ? "admin" : role === "c" ? "volunteer" : "reviewer",
    },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  // Straight to the other site: a redirect to our own /auth/to-books would be
  // fetched by the client router, which cannot follow it across sites.
  if (toBooks && booksSignInEnabled()) {
    redirect(`${BOOKS_URL}/sso#${await signBooksTicket({ name: displayName, role, person: null })}`);
  }
  redirect("/dashboard");
}

export async function logoutAction() {
  const cookieStore = await cookies();
  // Capture the actor label before we delete the cookies so the audit
  // entry still attributes the sign-out to a person.
  const actorLabel = cookieStore.get(ACTOR_COOKIE_NAME)?.value ?? null;
  const meta = await captureRequestMeta();

  cookieStore.delete(AUTH_COOKIE_NAME);
  cookieStore.delete(ACTOR_COOKIE_NAME);
  cookieStore.delete(IS_ADMIN_HINT_COOKIE_NAME);
  cookieStore.delete(BOOKS_PERSON_COOKIE_NAME);

  await recordAudit({
    actorId: null,
    action: "signed_out",
    objectType: "auth",
    metadata: { actor_label: actorLabel },
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  // "checked": do not come straight back in through the book platform.
  redirect("/login?checked=1");
}
