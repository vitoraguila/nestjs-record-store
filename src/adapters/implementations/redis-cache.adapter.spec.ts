import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { RedisCacheAdapter } from './redis-cache.adapter';

describe('RedisCacheAdapter', () => {
  let adapter: RedisCacheAdapter;
  let cacheManager: any;

  beforeEach(async () => {
    cacheManager = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      store: {
        reset: jest.fn(),
        keys: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RedisCacheAdapter,
        {
          provide: CACHE_MANAGER,
          useValue: cacheManager,
        },
      ],
    }).compile();

    adapter = module.get<RedisCacheAdapter>(RedisCacheAdapter);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('should get value from cache', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      cacheManager.get.mockResolvedValue(value);

      const result = await adapter.get(key);

      expect(cacheManager.get).toHaveBeenCalledWith(key);
      expect(result).toEqual(value);
    });

    it('should return null when value is falsy', async () => {
      const key = 'test-key';
      cacheManager.get.mockResolvedValue(undefined);

      const result = await adapter.get(key);

      expect(result).toBeNull();
    });

    it('should return null and log warning on cache error', async () => {
      const key = 'test-key';
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      cacheManager.get.mockRejectedValue(new Error('Cache error'));

      const result = await adapter.get(key);

      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalledWith('Cache get failed for key test-key:', 'Cache error');
      consoleSpy.mockRestore();
    });
  });

  describe('set', () => {
    it('should set value in cache with default TTL', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      cacheManager.set.mockResolvedValue(undefined);

      await adapter.set(key, value);

      expect(cacheManager.set).toHaveBeenCalledWith(key, value, 300);
    });

    it('should set value in cache with custom TTL', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      const ttl = 600;
      cacheManager.set.mockResolvedValue(undefined);

      await adapter.set(key, value, ttl);

      expect(cacheManager.set).toHaveBeenCalledWith(key, value, ttl);
    });

    it('should log warning on cache set error', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      cacheManager.set.mockRejectedValue(new Error('Cache error'));

      await adapter.set(key, value);

      expect(consoleSpy).toHaveBeenCalledWith('Cache set failed for key test-key:', 'Cache error');
      consoleSpy.mockRestore();
    });
  });

  describe('del', () => {
    it('should delete key from cache', async () => {
      const key = 'test-key';
      cacheManager.del.mockResolvedValue(undefined);

      await adapter.del(key);

      expect(cacheManager.del).toHaveBeenCalledWith(key);
    });

    it('should log warning on cache delete error', async () => {
      const key = 'test-key';
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      cacheManager.del.mockRejectedValue(new Error('Cache error'));

      await adapter.del(key);

      expect(consoleSpy).toHaveBeenCalledWith('Cache delete failed for key test-key:', 'Cache error');
      consoleSpy.mockRestore();
    });
  });

  describe('clear', () => {
    it('should reset cache store', async () => {
      cacheManager.store.reset.mockResolvedValue(undefined);

      await adapter.clear();

      expect(cacheManager.store.reset).toHaveBeenCalled();
    });

    it('should handle when store does not support reset', async () => {
      cacheManager.store = {};

      await expect(adapter.clear()).resolves.not.toThrow();
    });

    it('should handle when store is undefined', async () => {
      cacheManager.store = undefined;

      await expect(adapter.clear()).resolves.not.toThrow();
    });

    it('should handle cache reset errors gracefully', async () => {
      cacheManager.store.reset.mockRejectedValue(new Error('Cache error'));

      await expect(adapter.clear()).resolves.not.toThrow();
    });
  });

  describe('invalidatePattern', () => {
    it('should invalidate pattern by deleting matching keys', async () => {
      const pattern = 'test-pattern:*';
      const keys = ['test-pattern:key1', 'test-pattern:key2'];
      cacheManager.store.keys.mockResolvedValue(keys);
      cacheManager.del.mockResolvedValue(undefined);

      await adapter.invalidatePattern(pattern);

      expect(cacheManager.store.keys).toHaveBeenCalledWith(pattern);
      expect(cacheManager.del).toHaveBeenCalledTimes(2);
      expect(cacheManager.del).toHaveBeenCalledWith('test-pattern:key1');
      expect(cacheManager.del).toHaveBeenCalledWith('test-pattern:key2');
    });

    it('should fallback to clear when store does not support keys', async () => {
      const pattern = 'test-pattern:*';
      cacheManager.store = {};
      cacheManager.store.reset = jest.fn().mockResolvedValue(undefined);

      await adapter.invalidatePattern(pattern);

      expect(cacheManager.store.reset).toHaveBeenCalled();
    });

    it('should fallback to clear when store is undefined', async () => {
      const pattern = 'test-pattern:*';
      cacheManager.store = undefined;

      await expect(adapter.invalidatePattern(pattern)).resolves.not.toThrow();
    });

    it('should fallback to clear on pattern invalidation error', async () => {
      const pattern = 'test-pattern:*';
      cacheManager.store.keys.mockRejectedValue(new Error('Cache error'));
      cacheManager.store.reset = jest.fn().mockResolvedValue(undefined);

      await adapter.invalidatePattern(pattern);

      expect(cacheManager.store.reset).toHaveBeenCalled();
    });

    it('should handle clear fallback errors silently', async () => {
      const pattern = 'test-pattern:*';
      cacheManager.store.keys.mockRejectedValue(new Error('Cache error'));
      cacheManager.store.reset = jest.fn().mockRejectedValue(new Error('Clear error'));

      await expect(adapter.invalidatePattern(pattern)).resolves.not.toThrow();
    });
  });

  describe('generateKey', () => {
    it('should generate consistent cache key', async () => {
      const keyType = 'test';
      const params = { id: '123', name: 'test' };

      const result = adapter.generateKey(keyType, params);

      expect(result).toMatch(/^test:[a-f0-9]{32}$/);
    });

    it('should generate same key for same parameters in different order', async () => {
      const keyType = 'test';
      const params1 = { id: '123', name: 'test' };
      const params2 = { name: 'test', id: '123' };

      const result1 = adapter.generateKey(keyType, params1);
      const result2 = adapter.generateKey(keyType, params2);

      expect(result1).toBe(result2);
    });

    it('should exclude undefined and null values from key generation', async () => {
      const keyType = 'test';
      const params1 = { id: '123', name: 'test', undefined: undefined, null: null };
      const params2 = { id: '123', name: 'test' };

      const result1 = adapter.generateKey(keyType, params1);
      const result2 = adapter.generateKey(keyType, params2);

      expect(result1).toBe(result2);
    });

    it('should generate different keys for different parameters', async () => {
      const keyType = 'test';
      const params1 = { id: '123', name: 'test1' };
      const params2 = { id: '123', name: 'test2' };

      const result1 = adapter.generateKey(keyType, params1);
      const result2 = adapter.generateKey(keyType, params2);

      expect(result1).not.toBe(result2);
    });

    it('should generate different keys for different key types', async () => {
      const params = { id: '123', name: 'test' };

      const result1 = adapter.generateKey('type1', params);
      const result2 = adapter.generateKey('type2', params);

      expect(result1).not.toBe(result2);
      expect(result1).toMatch(/^type1:/);
      expect(result2).toMatch(/^type2:/);
    });

    it('should handle empty parameters', async () => {
      const keyType = 'test';
      const params = {};

      const result = adapter.generateKey(keyType, params);

      expect(result).toMatch(/^test:[a-f0-9]{32}$/);
    });

    it('should handle complex nested objects', async () => {
      const keyType = 'test';
      const params = {
        user: { id: 123, settings: { theme: 'dark' } },
        filters: ['filter1', 'filter2'],
        page: 1,
      };

      const result = adapter.generateKey(keyType, params);

      expect(result).toMatch(/^test:[a-f0-9]{32}$/);
    });
  });
});