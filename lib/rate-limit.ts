// lib/rate-limit.ts
//
// Lightweight per-process sliding-window rate limiter. Fine for a single
// region / single-instance Vercel deployment with a small reviewer team.
// For multi-region or higher load, swap in Upstash Redis.

const buckets = new Map<string, number[]>();

export interface RateLimitResult {
  ok: boolean;
  retryAfterSec: number;
  remaining: number;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSec: number,
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowSec * 1000;
  const arr = (buckets.get(key) ?? []).filter((t) => t > cutoff);
  if (arr.length >= maxRequests) {
    const oldest = arr[0];
    const retry = Math.ceil((oldest + windowSec * 1000 - now) / 1000);
    return { ok: false, retryAfterSec: Math.max(1, retry), remaining: 0 };
  }
  arr.push(now);
  buckets.set(key, arr);
  return { ok: true, retryAfterSec: 0, remaining: maxRequests - arr.length };
}

/** Build a stable key from a NextRequest. */
export function rateLimitKey(req: { headers: Headers }, scope: string): string {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "anon";
  return `${scope}:${ip}`;
}
