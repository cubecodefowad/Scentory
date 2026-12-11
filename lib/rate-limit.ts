/**
 * Small in-memory rate limiter. One token bucket per key.
 *
 * These limits reset when the server restarts, and each server process keeps
 * its own buckets. For production across several instances, use Upstash Redis
 * (or another shared store) and keep the same limit values.
 */
export const RATE_LIMITS = {
  /** AI routes: about 20 requests per 10 minutes for one IP address. */
  aiIp: { capacity: 20, refillMs: 30_000 },
  /** AI routes: 60 requests per hour for one signed-in user. */
  aiUser: { capacity: 60, refillMs: 60_000 },
  /** Review writes: 30 per minute for one IP address. */
  reviewWrite: { capacity: 30, refillMs: 2_000 },
} as const;

type Rule = { capacity: number; refillMs: number };
type Bucket = { tokens: number; updatedAt: number };

const buckets = new Map<string, Bucket>();

export type LimitResult = { allowed: true } | { allowed: false; retryAfter: number };

/** Take one token. Refill is smooth, so a full bucket recovers in capacity × refillMs. */
export function take(key: string, rule: Rule): LimitResult {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { tokens: rule.capacity, updatedAt: now };
  const refill = (now - bucket.updatedAt) / rule.refillMs;
  bucket.tokens = Math.min(rule.capacity, bucket.tokens + refill);
  bucket.updatedAt = now;

  if (bucket.tokens < 1) {
    buckets.set(key, bucket);
    const waitMs = (1 - bucket.tokens) * rule.refillMs;
    return { allowed: false, retryAfter: Math.max(1, Math.ceil(waitMs / 1000)) };
  }

  bucket.tokens -= 1;
  buckets.set(key, bucket);

  // Keep the map small on a long-running server.
  if (buckets.size > 5_000) {
    for (const [entry, value] of buckets) {
      if (value.tokens >= rule.capacity && now - value.updatedAt > 600_000) {
        buckets.delete(entry);
      }
    }
  }

  return { allowed: true };
}

/** The first proxy address, or a stable fallback when no header is present. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export const TOO_MANY_MESSAGE = "Too many requests. Try again in a minute.";

function tooMany(retryAfter: number): Response {
  return new Response(
    JSON.stringify({ error: "rate_limited", message: TOO_MANY_MESSAGE, retryAfter }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(retryAfter),
        "Cache-Control": "no-store",
      },
    },
  );
}

/** Check the IP bucket, then the user bucket when a user is signed in. */
export function guardAiRequest(request: Request, userId: string | null): Response | null {
  const ip = take(`ai:ip:${clientIp(request)}`, RATE_LIMITS.aiIp);
  if (!ip.allowed) return tooMany(ip.retryAfter);
  if (userId) {
    const user = take(`ai:user:${userId}`, RATE_LIMITS.aiUser);
    if (!user.allowed) return tooMany(user.retryAfter);
  }
  return null;
}

/** Check the IP bucket for review writes. */
export function guardReviewWrite(request: Request): Response | null {
  const result = take(`review-write:ip:${clientIp(request)}`, RATE_LIMITS.reviewWrite);
  return result.allowed ? null : tooMany(result.retryAfter);
}
