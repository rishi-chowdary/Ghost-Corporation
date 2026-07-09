import Redis from "ioredis";
export declare function connectRedis(url: string): Redis;
export declare function disconnectRedis(): Promise<void>;
export declare function getRedisClient(): Redis;
/**
 * Cache helper utilities
 */
export declare const redisCache: {
    get<T>(key: string): Promise<T | null>;
    set(key: string, value: any, ttlSeconds?: number): Promise<void>;
    del(key: string): Promise<void>;
};
//# sourceMappingURL=redis.d.ts.map