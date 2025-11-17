import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { createHash } from 'crypto';
import { CacheAdapter } from '../interfaces/cache-adapter.interface';

@Injectable()
export class RedisCacheAdapter implements CacheAdapter {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.cacheManager.get<T>(key);
      return value || null;
    } catch (error) {
      console.warn(`Cache get failed for key ${key}:`, error.message);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttl = 300): Promise<void> {
    try {
      await this.cacheManager.set(key, value, ttl);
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

  async clear(): Promise<void> {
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

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const store = (
        this.cacheManager as {
          store?: { keys(pattern: string): Promise<string[]> };
        }
      ).store;
      if (store && store.keys) {
        const keys = await store.keys(pattern);
        for (const key of keys) {
          await this.del(key);
        }
      } else {
        console.warn('Cache pattern invalidation: using reset fallback strategy');
        await this.clear();
      }
    } catch (error) {
      console.warn(`Failed to invalidate pattern ${pattern}:`, error.message);
      await this.clear();
    }
  }

  generateKey(keyType: string, params: Record<string, any>): string {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((result, key) => {
        if (params[key] !== undefined && params[key] !== null) {
          result[key] = params[key];
        }
        return result;
      }, {});

    const hash = createHash('md5').update(JSON.stringify(sortedParams)).digest('hex');

    return `${keyType}:${hash}`;
  }
}
