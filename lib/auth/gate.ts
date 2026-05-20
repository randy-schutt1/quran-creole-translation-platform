// lib/auth/gate.ts
//
// Shared-password gate. One password (APP_PASSWORD env var) used by everyone.
//
// Uses the Web Crypto API (not node:crypto) so this module is safe to import
// from Edge-runtime middleware AND from Node-runtime route handlers and
// Server Actions.

export const AUTH_COOKIE_NAME = "qctp_auth";

function getSecret(): string {
  return process.env.AUTH_COOKIE_SECRET ?? "dev-secret-please-change";
}
function getAppPassword(): string {
  return process.env.APP_PASSWORD ?? "";
}

/** Constant-time string comparison. Works in Edge runtime (no Buffer). */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function bytesToHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacHex(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return bytesToHex(sig);
}

/** Returns true iff the submitted password matches APP_PASSWORD. */
export function passwordMatches(submitted: string): boolean {
  const expected = getAppPassword();
  if (!expected) return false;
  return safeEqual(submitted, expected);
}

/**
 * Cookie value is `<timestamp>.<hmac(timestamp)>`. The HMAC is keyed on
 * AUTH_COOKIE_SECRET so a stolen cookie can't be re-signed elsewhere.
 */
export async function signCookie(): Promise<string> {
  const ts = String(Date.now());
  const mac = await hmacHex(ts, getSecret());
  return `${ts}.${mac}`;
}

/** Returns true iff the cookie is a valid signed timestamp not older than 30 days. */
export async function verifyCookie(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const [ts, mac] = value.split(".");
  if (!ts || !mac) return false;
  const expectedMac = await hmacHex(ts, getSecret());
  if (!safeEqual(mac, expectedMac)) return false;
  const ageMs = Date.now() - Number(ts);
  if (!Number.isFinite(ageMs) || ageMs < 0) return false;
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  return ageMs < THIRTY_DAYS;
}

/** True if APP_PASSWORD is configured. When unset, the gate is open (mock mode). */
export function gateEnabled(): boolean {
  return Boolean(getAppPassword());
}
