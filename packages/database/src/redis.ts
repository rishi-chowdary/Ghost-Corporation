import Redis from "ioredis";
import { logger } from "@ghost-corp/shared";

let redisClient: Redis | null = null;

export function connectRedis(url: string): Redis {
  if (redisClient) return redisClient;

  redisClient = new Redis(url, {
    maxRetriesPerRequest: 5,
    reconnectOnError(err) {
      logger.error({ err }, "Redis triggering reconnect on error");
      return true;
    },
  });

  redisClient.on("connect", () => {
    logger.info("Redis connection established successfully");
  });

  redisClient.on("error", (err) => {
    logger.error({ err }, "Redis client error occurred");
  });

  return redisClient;
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info("Redis connection closed");
  }
}

export function getRedisClient(): Redis {
  if (!redisClient) {
    throw new Error(
      "Redis client is not initialized. Please call connectRedis() first."
    );
  }
  return redisClient;
}

/**
 * Cache helper utilities
 */
export const redisCache = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const val = await getRedisClient().get(key);
      return val ? (JSON.parse(val) as T) : null;
    } catch (err) {
      logger.error({ err, key }, "Failed to GET from Redis Cache");
      return null;
    }
  },

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    try {
      const client = getRedisClient();
      const serialized = JSON.stringify(value);
      if (ttlSeconds) {
        await client.set(key, serialized, "EX", ttlSeconds);
      } else {
        await client.set(key, serialized);
      }
    } catch (err) {
      logger.error({ err, key }, "Failed to SET to Redis Cache");
    }
  },

  async del(key: string): Promise<void> {
    try {
      await getRedisClient().del(key);
    } catch (err) {
      logger.error({ err, key }, "Failed to DELETE from Redis Cache");
    }
  },
};
