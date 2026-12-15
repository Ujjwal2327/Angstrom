// lib/rateLimit.js
//
// Fixed-window counter in Redis: the first request in a window starts a
// timer, every request adds one, and once the count passes `limit` further
// requests are refused until the timer runs out.
//
// Fails OPEN: if Redis is down or slow, requests are allowed through.
// Redis is only a best-effort cache here (see lib/redis.js), and a cache
// outage should not stop people from saving their profile.
import redis from "@/lib/redis";

export async function rateLimit(key, limit, windowSec) {
  try {
    const redisKey = `rl:${key}`;

    // One round trip in the normal case: increment and read the timer together.
    const results = await redis.multi().incr(redisKey).ttl(redisKey).exec();
    const count = results?.[0]?.[1];
    let ttl = results?.[1]?.[1];
    if (typeof count !== "number") return { ok: true, retryAfter: 0 };

    // ttl < 0 means the key has no timer: it is brand new, or an earlier
    // request died between INCR and EXPIRE. Set it here so a key can never
    // be stuck without an expiry.
    if (typeof ttl !== "number" || ttl < 0) {
      await redis.expire(redisKey, windowSec);
      ttl = windowSec;
    }

    return { ok: count <= limit, retryAfter: Math.max(ttl, 1) };
  } catch (error) {
    console.error("[rateLimit] check failed, allowing request:", error.message);
    return { ok: true, retryAfter: 0 };
  }
}
