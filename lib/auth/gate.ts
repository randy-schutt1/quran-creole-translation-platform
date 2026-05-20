// lib/auth/gate.ts
//
// Shared-password gate. One password, set via APP_PASSWORD env var, used by
// everyone (imam + reviewers). On successful login we set a signed HTTP-only
// cookie; middleware checks it on every request.
//
// This is intentionally simpler than Supabase Auth — the imam wanted "one
// universal password" rather than per-user accounts. For per-user RLS we'd
// need to revisit Supabase Auth (see Phase 2.2 notes).

import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

export const AUTH_COOKIE_NAME = "qctp_auth";

const SECRET = process.env.AUTH_COOKIE_SECRET ?? "dev-secret-please-change";
const APP_PASSWORD = process.env.APP_PASSWORD ?? "";

/** Constant-time string comparison. */
function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

/** Returns true iff the submitted password matches APP_PASSWORD. */
export function passwordMatches(submitted: string): boolean {
  if (!APP_PASSWORD) return false;
  return safeEqual(submitted, APP_PASSWORD);
}

/**
 * Cookie value is `<timestamp>.<hmac(timestamp)>`. The HMAC is keyed on
 * AUTH_COOKIE_SECRET so a stolen cookie can't be re-signed elsewhere.
 */
export function signCookie(): string {
  const ts = String(Date.now());
  const mac = createHmac("sha256", SECRET).update(ts).digest("hex");
  return `${ts}.${mac}`;
}

/** Returns true iff the cookie is a valid signed timestamp not older than 30 days. */
export function verifyCookie(value: string | undefined): boolean {
  if (!value) return false;
  const [ts, mac] = value.split(".");
  if (!ts || !mac) return false;
  const expectedMac = createHmac("sha256", SECRET).update(ts).digest("hex");
  if (!safeEqual(mac, expectedMac)) return false;
  const ageMs = Date.now() - Number(ts);
  if (!Number.isFinite(ageMs) || ageMs < 0) return false;
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  return ageMs < THIRTY_DAYS;
}

/** True if APP_PASSWORD is configured. When unset, the gate is open (mock mode). */
export function gateEnabled(): boolean {
  return Boolean(APP_PASSWORD);
}
