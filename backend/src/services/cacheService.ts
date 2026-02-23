import Redis from 'ioredis';

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

redis.on('error', (err) => console.error('[Redis Cache Error]:', err));
redis.on('connect', () => console.log('[Redis Cache] Connected'));

export class CacheService {
  // Cache meal plans for 1 hour
  static async getMealPlan(userId: string): Promise<any | null> {
    try {
      const cached = await redis.get(`meal_plan:${userId}`);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      console.error('[Cache] Get error:', error);
      return null;
    }
  }

  static async setMealPlan(userId: string, data: any): Promise<void> {
    try {
      await redis.setex(`meal_plan:${userId}`, 3600, JSON.stringify(data)); // 1 hour
    } catch (error) {
      console.error('[Cache] Set error:', error);
    }
  }

  // Cache personalized decisions for 10 minutes
  static async getDecision(userId: string): Promise<any | null> {
    try {
      const cached = await redis.get(`decision:${userId}`);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      console.error('[Cache] Get decision error:', error);
      return null;
    }
  }

  static async setDecision(userId: string, data: any): Promise<void> {
    try {
      await redis.setex(`decision:${userId}`, 600, JSON.stringify(data)); // 10 min
    } catch (error) {
      console.error('[Cache] Set decision error:', error);
    }
  }

  // Image URL cache (24 hours)
  static async getImageUrl(dishName: string): Promise<string | null> {
    try {
      return await redis.get(`image:${dishName.toLowerCase()}`);
    } catch (error) {
      return null;
    }
  }

  static async setImageUrl(dishName: string, url: string): Promise<void> {
    try {
      await redis.setex(`image:${dishName.toLowerCase()}`, 86400, url); // 24 hours
    } catch (error) {
      console.error('[Cache] Set image error:', error);
    }
  }

  // Clear user's cache when preferences change
  static async clearUserCache(userId: string): Promise<void> {
    try {
      await redis.del(`meal_plan:${userId}`, `decision:${userId}`, `sub:${userId}`);
      console.log(`[Cache] Cleared cache for user ${userId}`);
    } catch (error) {
      console.error('[Cache] Clear error:', error);
    }
  }

  // Generic get/set with TTL (used by subscription middleware, etc.)
  static async get(key: string): Promise<string | null> {
    try {
      return await redis.get(key);
    } catch (error) {
      console.error('[Cache] Generic get error:', error);
      return null;
    }
  }

  static async setWithTTL(key: string, value: string, ttlSeconds: number): Promise<void> {
    try {
      await redis.setex(key, ttlSeconds, value);
    } catch (error) {
      console.error('[Cache] Generic set error:', error);
    }
  }

  static async del(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (error) {
      console.error('[Cache] Del error:', error);
    }
  }
}

export default CacheService;
