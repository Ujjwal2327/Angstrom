// lib/redis.js
import Redis from "ioredis";

let redisInstance;

function getRedisClient() {
  if (!redisInstance) {
    redisInstance = new Redis(process.env.REDIS_URL, {
      // Keeps local, preview and production entries apart when they share
      // one Redis database.
      keyPrefix: `angstrom:${process.env.VERCEL_ENV || "development"}:`,

      // The first connection in `next dev` can be slow while pages compile.
      connectTimeout: process.env.NODE_ENV === "development" ? 10000 : 1000,
      commandTimeout: process.env.NODE_ENV === "development" ? 5000 : 800,
      maxRetriesPerRequest: 0,

      // Always reconnect. Returning null here would leave a warm instance
      // without a cache (and unable to invalidate) for the rest of its life.
      retryStrategy: (times) =>
        Math.min(times * 200, 2000) + Math.floor(Math.random() * 200),
    });

    redisInstance.on("error", (err) => {
      // Log but never rethrow — Redis is a cache, not a source of truth.
      console.error("[Redis] connection error:", err.message);
    });
  }
  return redisInstance;
}

const redis = getRedisClient();
export default redis;

const REDIS_EXPIRE = parseInt(process.env.REDIS_EXPIRE || "604800", 10);

const USABLE_STATES = new Set([
  "connecting",
  "connect",
  "ready",
  "reconnecting",
]);

function isRedisUsable() {
  return USABLE_STATES.has(redis.status);
}

// All cache operations are best-effort — a miss is not an error.
export async function handleRedisOperation(
  operation,
  key,
  value = null,
  expire = REDIS_EXPIRE,
) {
  if (!isRedisUsable()) return null;

  try {
    switch (operation) {
      case "get":
        return await redis.get(key);
      case "set":
        return expire
          ? await redis.set(key, value, "EX", expire)
          : await redis.set(key, value);
      case "del":
        return await redis.del(key);
      default:
        throw new Error(`Unsupported Redis operation: ${operation}`);
    }
  } catch (error) {
    console.error(
      `[Redis] "${operation}" on "${key}" failed, using DB:`,
      error.message,
    );
    // A failed SET can leave the old value behind, so try to remove it.
    if (operation === "set" && isRedisUsable()) {
      redis.del(key).catch(() => {});
    }
    return null;
  }
}

// Call BEFORE writing to Postgres, so a function that dies mid-save cannot
// leave the old profile cached.
export async function invalidateUserCache(email, username) {
  await Promise.all([
    handleRedisOperation("del", `email:${email}`),
    handleRedisOperation("del", `username:${username}`),
  ]);
}

export async function updateUserCache(user, oldUsername = null) {
  const ops = [
    handleRedisOperation("set", `username:${user.username}`, user.email),
    handleRedisOperation("set", `email:${user.email}`, JSON.stringify(user)),
  ];
  if (oldUsername && oldUsername !== user.username) {
    ops.push(handleRedisOperation("del", `username:${oldUsername}`));
  }
  await Promise.all(ops);
}
