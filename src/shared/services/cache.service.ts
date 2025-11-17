import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { createHash } from 'crypto';

export interface CacheOptions {
  ttl?: number;
  pattern?: string;
}

@Injectable()
export class CacheService {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  async get<T>(key: string): Promise<T | undefined> {
    try {
      return await this.cacheManager.get<T>(key);
    } catch (error) {
      console.warn(`Cache get failed for key ${key}:`, error.message);
      return undefined;
    }
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    try {
      await this.cacheManager.set(key, value, ttl || 300);
    } catch (error) {
      console.warn(`Cache set failed for key ${key}:`, error.message);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.cacheManager.del(key);
    } catch (error) {
      console.warn(`Cache delete failed for key ${key}:`, error.message);
    }
  }

  async reset(): Promise<void> {
    try {
      const store = (this.cacheManager as { store?: { reset(): Promise<void> } }).store;
      if (store && store.reset) {
        await store.reset();
      } else {
        console.warn('Cache store does not support reset operation');
      }
    } catch (error) {
      console.warn('Cache reset failed:', error.message);
    }
  }

  generateSearchKey(params: Record<string, string | number | boolean>): string {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((result, key) => {
        if (params[key] !== undefined && params[key] !== null) {
          result[key] = params[key];
        }
        return result;
      }, {});

    const hash = createHash('md5').update(JSON.stringify(sortedParams)).digest('hex');

    return `search:${hash}`;
  }

  generateCountKey(filters: Record<string, string | number | boolean>): string {
    const hash = createHash('md5').update(JSON.stringify(filters)).digest('hex');

    return `count:${hash}`;
  }

  generateRecordKey(id: string): string {
    return `record:${id}`;
  }

  async invalidateSearchCaches(): Promise<void> {
    try {
      const store = (this.cacheManager as { store?: { keys(pattern: string): Promise<string[]> } }).store;
      if (store && store.keys) {
        const keys = await store.keys('search:*');
        const countKeys = await store.keys('count:*');
        const allKeys = [...keys, ...countKeys];

        for (const key of allKeys) {
          await this.del(key);
        }
      } else {
        console.warn('Cache invalidation: using reset fallback strategy');
        await this.reset();
      }
    } catch (error) {
      console.warn('Failed to invalidate search caches:', error.message);
      await this.reset();
    }
  }

  async invalidateRecordCache(id: string): Promise<void> {
    await this.del(this.generateRecordKey(id));
  }
}
