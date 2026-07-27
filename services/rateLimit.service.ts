/**
 * In-memory sliding-window rate limiter.
 * Key: `${ip}:${widgetId}` — limits submissions per IP per widget.
 */

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10);
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX || '10', 10);

// Map of key -> array of timestamps
const windowMap = new Map<string, number[]>();

// Clean up old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of windowMap.entries()) {
    const filtered = timestamps.filter((t) => now - t < WINDOW_MS);
    if (filtered.length === 0) {
      windowMap.delete(key);
    } else {
      windowMap.set(key, filtered);
    }
  }
}, 5 * 60 * 1000);

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

/**
 * Check rate limit for a given IP and widget.
 * Returns whether the request is allowed plus metadata.
 */
export function checkRateLimit(ip: string, widgetId: string): RateLimitResult {
  const key = `${ip}:${widgetId}`;
  const now = Date.now();

  // Get or create the timestamp array
  let timestamps = windowMap.get(key) || [];

  // Remove timestamps outside the window
  timestamps = timestamps.filter((t) => now - t < WINDOW_MS);

  if (timestamps.length >= MAX_REQUESTS) {
    const oldestInWindow = timestamps[0];
    const resetMs = WINDOW_MS - (now - oldestInWindow);
    return {
      allowed: false,
      remaining: 0,
      resetMs,
    };
  }

  // Record this request
  timestamps.push(now);
  windowMap.set(key, timestamps);

  return {
    allowed: true,
    remaining: MAX_REQUESTS - timestamps.length,
    resetMs: WINDOW_MS,
  };
}

/** Reset rate limit state (for testing) */
export function resetRateLimits(): void {
  windowMap.clear();
}

/** Get current config (for testing) */
export function getRateLimitConfig() {
  return { windowMs: WINDOW_MS, maxRequests: MAX_REQUESTS };
}
