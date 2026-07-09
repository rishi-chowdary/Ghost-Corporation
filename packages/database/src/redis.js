"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisCache = void 0;
exports.connectRedis = connectRedis;
exports.disconnectRedis = disconnectRedis;
exports.getRedisClient = getRedisClient;
const ioredis_1 = __importDefault(require("ioredis"));
const shared_1 = require("@ghost-corp/shared");
let redisClient = null;
function connectRedis(url) {
    if (redisClient)
        return redisClient;
    redisClient = new ioredis_1.default(url, {
        maxRetriesPerRequest: 5,
        reconnectOnError(err) {
            shared_1.logger.error({ err }, "Redis triggering reconnect on error");
            return true;
        },
    });
    redisClient.on("connect", () => {
        shared_1.logger.info("Redis connection established successfully");
    });
    redisClient.on("error", (err) => {
        shared_1.logger.error({ err }, "Redis client error occurred");
    });
    return redisClient;
}
async function disconnectRedis() {
    if (redisClient) {
        await redisClient.quit();
        redisClient = null;
        shared_1.logger.info("Redis connection closed");
    }
}
function getRedisClient() {
    if (!redisClient) {
        throw new Error("Redis client is not initialized. Please call connectRedis() first.");
    }
    return redisClient;
}
/**
 * Cache helper utilities
 */
exports.redisCache = {
    async get(key) {
        try {
            const val = await getRedisClient().get(key);
            return val ? JSON.parse(val) : null;
        }
        catch (err) {
            shared_1.logger.error({ err, key }, "Failed to GET from Redis Cache");
            return null;
        }
    },
    async set(key, value, ttlSeconds) {
        try {
            const client = getRedisClient();
            const serialized = JSON.stringify(value);
            if (ttlSeconds) {
                await client.set(key, serialized, "EX", ttlSeconds);
            }
            else {
                await client.set(key, serialized);
            }
        }
        catch (err) {
            shared_1.logger.error({ err, key }, "Failed to SET to Redis Cache");
        }
    },
    async del(key) {
        try {
            await getRedisClient().del(key);
        }
        catch (err) {
            shared_1.logger.error({ err, key }, "Failed to DELETE from Redis Cache");
        }
    },
};
//# sourceMappingURL=redis.js.map