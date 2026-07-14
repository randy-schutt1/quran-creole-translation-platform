// lib/auth/gate.ts
//
// Shared-password gate with optional admin role.
//
// Three passwords are supported:
//   - APP_PASSWORD       — reviewer / imam                 → role "u"
//   - ADMIN_PASSWORD     — project owner / Abdar           → role "a"
//   - VOLUNTEER_PASSWORD — comment-only volunteers         → role "c"
//
// The signed cookie carries the role so middleware / server actions can
// gate /admin and destructive endpoints without re-asking for the password.
// The volunteer ("c") role can read the app and add discussion notes /
// comments, but every translation-mutating server action excludes it (see
// lib/auth/roles.ts → getSharedGateSession, which maps "c" to ["commenter"]).
//
// Uses the Web Crypto API (not node:crypto) so this module is safe to import
// from Edge-runtime middleware AND from Node-runtime route handlers and
// Server Actions.

export const AUTH_COOKIE_NAME = "qctp_auth";

/** Cookie role values. "u" = user/reviewer, "a" = admin, "c" = comment-only volunteer. */
export type AuthRole = "u" | "a" | "c";

const DEV_FALLBACK_SECRET = "dev-secret-please-change";

function getSecret(): string {
  const secret = process.env.AUTH_COOKIE_SECRET;
  // In production a missing secret would mean every cookie is signed with a
  // publicly known constant — anyone could forge an admin session. Fail
  // closed instead of falling back.
  if (!secret || secret === DEV_FALLBACK_SECRET) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "AUTH_COOKIE_SECRET must be set to a long random value in production — refusing to sign/verify session cookies with the dev fallback.",
      );
    }
    return DEV_FALLBACK_SECRET;
  }
  return secret;
}
function getAppPassword(): string {
  return process.env.APP_PASSWORD ?? "";
}
function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD ?? "";
}
function getVolunteerPassword(): string {
  return process.env.VOLUNTEER_PASSWORD ?? "";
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

/**
 * Returns the role the submitted password unlocks, or null if neither
 * password matches. Admin is checked first so that if both env vars
 * accidentally collide on the same value, admin wins (fail-secure for
 * the legitimate operator).
 */
export function rolePasswordMatches(submitted: string): AuthRole | null {
  const adminExpected = getAdminPassword();
  if (adminExpected && safeEqual(submitted, adminExpected)) return "a";
  const userExpected = getAppPassword();
  if (userExpected && safeEqual(submitted, userExpected)) return "u";
  // Volunteer (comment-only) password. Only honored when it is distinct from
  // the admin/reviewer passwords, so a misconfigured duplicate can never (a)
  // silently grant volunteers reviewer access, nor (b) downgrade reviewers to
  // comment-only. Distinctness is the operator's responsibility; this is the
  // fail-safe.
  const volunteerExpected = getVolunteerPassword();
  if (
    volunteerExpected &&
    volunteerExpected !== adminExpected &&
    volunteerExpected !== userExpected &&
    safeEqual(submitted, volunteerExpected)
  ) {
    return "c";
  }
  return null;
}

/** Back-compat helper used by anything that just wants a yes/no. */
export function passwordMatches(submitted: string): boolean {
  return rolePasswordMatches(submitted) !== null;
}

/**
 * Cookie value is `<timestamp>.<role>.<hmac(timestamp + "." + role)>`.
 * The HMAC binds the timestamp AND the role so a reviewer cannot
 * promote themselves to admin by flipping a single byte.
 */
export async function signCookie(role: AuthRole = "u"): Promise<string> {
  const ts = String(Date.now());
  const message = `${ts}.${role}`;
  const mac = await hmacHex(message, getSecret());
  return `${ts}.${role}.${mac}`;
}

interface VerifyResult {
  ok: boolean;
  role: AuthRole | null;
}

/**
 * Parse + verify a signed cookie. Returns `{ ok, role }` so callers can
 * gate features on role without a second round-trip.
 *
 * Accepts the legacy 2-part format `<timestamp>.<hmac>` issued before the
 * role field was added and treats it as role "u" so existing reviewer
 * sessions don't get evicted by a deploy.
 */
export async function verifyCookieDetailed(value: string | undefined): Promise<VerifyResult> {
  if (!value) return { ok: false, role: null };
  const parts = value.split(".");
  if (parts.length !== 2 && parts.length !== 3) return { ok: false, role: null };

  let ts: string;
  let role: AuthRole;
  let mac: string;
  let message: string;

  if (parts.length === 2) {
    // Legacy format: <ts>.<mac> — implicit role "u".
    [ts, mac] = parts;
    role = "u";
    message = ts;
  } else {
    const [tsPart, rolePart, macPart] = parts;
    if (rolePart !== "u" && rolePart !== "a" && rolePart !== "c") return { ok: false, role: null };
    ts = tsPart;
    role = rolePart;
    mac = macPart;
    message = `${ts}.${role}`;
  }

  const expectedMac = await hmacHex(message, getSecret());
  if (!safeEqual(mac, expectedMac)) return { ok: false, role: null };
  const ageMs = Date.now() - Number(ts);
  if (!Number.isFinite(ageMs) || ageMs < 0) return { ok: false, role: null };
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  if (ageMs >= THIRTY_DAYS) return { ok: false, role: null };
  return { ok: true, role };
}

/** Back-compat: true iff the cookie is a valid signed timestamp not older than 30 days. */
export async function verifyCookie(value: string | undefined): Promise<boolean> {
  const r = await verifyCookieDetailed(value);
  return r.ok;
}

/** True iff the cookie is valid AND the role is admin. */
export async function verifyAdminCookie(value: string | undefined): Promise<boolean> {
  const r = await verifyCookieDetailed(value);
  return r.ok && r.role === "a";
}

/** True if any gate password is configured. When all are unset, the gate is open (mock mode). */
export function gateEnabled(): boolean {
  return Boolean(getAppPassword() || getAdminPassword() || getVolunteerPassword());
}

/** True if an admin password is configured. When unset, no one can be admin. */
export function adminGateEnabled(): boolean {
  return Boolean(getAdminPassword());
}
