/**
 * src/lib/rate-limit.ts
 *
 * Lightweight sliding-window rate limiter for authentication & sensitive endpoints.
 * Prevents brute-force credential stuffing, registration spam, and token enumeration.
 */

interface BucketEntry {
  timestamps: number[]
}

const buckets = new Map<string, BucketEntry>()

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

/**
 * Checks and records a request against a sliding window.
 * @param key Unique identifier (e.g. `login:127.0.0.1` or `forgot:user@college.edu`)
 * @param maxRequests Maximum requests allowed in `windowMs`
 * @param windowMs Sliding window duration in milliseconds
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()
  const cutoff = now - windowMs
  const existing = buckets.get(key)
  const validTimestamps = existing
    ? existing.timestamps.filter((t) => t > cutoff)
    : []

  if (validTimestamps.length >= maxRequests) {
    const oldest = validTimestamps[0] ?? now
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    buckets.set(key, { timestamps: validTimestamps })
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    }
  }

  validTimestamps.push(now)
  buckets.set(key, { timestamps: validTimestamps })

  // Periodically prune stale buckets to prevent unbounded memory growth
  if (buckets.size > 5000) {
    for (const [bKey, bVal] of buckets.entries()) {
      if (bVal.timestamps.every((t) => t <= cutoff)) {
        buckets.delete(bKey)
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - validTimestamps.length),
    retryAfterSeconds: 0,
  }
}

/**
 * Extracts client IP address safely from request headers.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }
  const realIp = request.headers.get("x-real-ip")?.trim()
  if (realIp) return realIp
  return "127.0.0.1"
}

/**
 * Clears all rate-limit buckets (used in automated tests).
 */
export function resetRateLimits(): void {
  buckets.clear()
}
