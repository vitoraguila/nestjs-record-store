import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { CacheService } from './cache.service';

interface MockCacheManager {
  get: jest.Mock;
  set: jest.Mock;
  del: jest.Mock;
  store: {
    keys: jest.Mock;
    reset?: jest.Mock;
  };
}

describe('CacheService', () => {
  let service: CacheService;
  let mockCacheManager: MockCacheManager;

  beforeEach(async () => {
    mockCacheManager = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      store: {
        keys: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CacheService,
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<CacheService>(CacheService);
  });

  describe('get', () => {
    it('should return cached value when key exists', async () => {
      const key = 'test-key';
      const cachedValue = { data: 'test data' };

      mockCacheManager.get.mockResolvedValue(cachedValue);

      const result = await service.get(key);

      expect(mockCacheManager.get).toHaveBeenCalledWith(key);
      expect(result).toEqual(cachedValue);
    });

    it('should return null when key does not exist', async () => {
      const key = 'non-existent-key';

      mockCacheManager.get.mockResolvedValue(null);

      const result = await service.get(key);

      expect(mockCacheManager.get).toHaveBeenCalledWith(key);
      expect(result).toBeNull();
    });

    it('should handle cache manager errors gracefully', async () => {
      const key = 'test-key';

      mockCacheManager.get.mockRejectedValue(new Error('Cache error'));

      const result = await service.get(key);

      expect(result).toBeUndefined();
    });
  });

  describe('set', () => {
    it('should set value with default TTL', async () => {
      const key = 'test-key';
      const value = { data: 'test data' };
      const defaultTTL = 300; // 5 minutes

      mockCacheManager.set.mockResolvedValue(undefined);

      await service.set(key, value);

      expect(mockCacheManager.set).toHaveBeenCalledWith(key, value, defaultTTL);
    });

    it('should set value with custom TTL', async () => {
      const key = 'test-key';
      const value = { data: 'test data' };
      const customTTL = 600;

      mockCacheManager.set.mockResolvedValue(undefined);

      await service.set(key, value, customTTL);

      expect(mockCacheManager.set).toHaveBeenCalledWith(key, value, customTTL);
    });

    it('should handle cache manager errors gracefully', async () => {
      const key = 'test-key';
      const value = { data: 'test data' };

      mockCacheManager.set.mockRejectedValue(new Error('Cache error'));

      // Should not throw an error
      await expect(service.set(key, value)).resolves.not.toThrow();
    });
  });

  describe('del', () => {
    it('should delete key successfully', async () => {
      const key = 'test-key';

      mockCacheManager.del.mockResolvedValue(1);

      await service.del(key);

      expect(mockCacheManager.del).toHaveBeenCalledWith(key);
    });

    it('should handle cache manager errors gracefully', async () => {
      const key = 'test-key';

      mockCacheManager.del.mockRejectedValue(new Error('Cache error'));

      // Should not throw an error
      await expect(service.del(key)).resolves.not.toThrow();
    });
  });

  describe('invalidateSearchCaches', () => {
    it('should invalidate all search and count caches', async () => {
      const searchKeys = ['search:abc123', 'search:def456'];
      const countKeys = ['count:xyz789'];

      mockCacheManager.store.keys.mockResolvedValueOnce(searchKeys).mockResolvedValueOnce(countKeys);
      mockCacheManager.del.mockResolvedValue(1);

      await service.invalidateSearchCaches();

      expect(mockCacheManager.store.keys).toHaveBeenCalledWith('search:*');
      expect(mockCacheManager.store.keys).toHaveBeenCalledWith('count:*');
      expect(mockCacheManager.del).toHaveBeenCalledTimes(3);
    });

    it('should handle cache manager errors gracefully', async () => {
      mockCacheManager.store.keys.mockRejectedValue(new Error('Cache error'));
      mockCacheManager.store.reset = jest.fn().mockResolvedValue(undefined);

      // Should not throw an error
      await expect(service.invalidateSearchCaches()).resolves.not.toThrow();
    });
  });

  describe('generateSearchKey', () => {
    it('should generate consistent MD5 hash for same input', () => {
      const params = { page: 1, limit: 10, search: 'artist' };

      const key1 = service.generateSearchKey(params);
      const key2 = service.generateSearchKey(params);

      expect(key1).toBe(key2);
      expect(key1).toMatch(/^search:[a-f0-9]{32}$/);
    });

    it('should generate different keys for different parameters', () => {
      const params1 = { page: 1, limit: 10 };
      const params2 = { page: 2, limit: 10 };

      const key1 = service.generateSearchKey(params1);
      const key2 = service.generateSearchKey(params2);

      expect(key1).not.toBe(key2);
    });

    it('should handle empty parameters', () => {
      const params = {};

      const key = service.generateSearchKey(params);

      expect(key).toMatch(/^search:[a-f0-9]{32}$/);
    });

    it('should sort object keys for consistent hashing', () => {
      const params1 = { b: 2, a: 1 };
      const params2 = { a: 1, b: 2 };

      const key1 = service.generateSearchKey(params1);
      const key2 = service.generateSearchKey(params2);

      expect(key1).toBe(key2);
    });

    it('should filter out undefined and null values', () => {
      const params1 = { a: 1, b: undefined, c: null, d: 2 };
      const params2 = { a: 1, d: 2 };

      const key1 = service.generateSearchKey(params1);
      const key2 = service.generateSearchKey(params2);

      expect(key1).toBe(key2);
    });
  });

  describe('generateRecordKey', () => {
    it('should generate record key with correct format', () => {
      const id = 'test-id-123';

      const key = service.generateRecordKey(id);

      expect(key).toBe('record:test-id-123');
    });
  });

  describe('invalidateRecordCache', () => {
    it('should delete specific record cache', async () => {
      const recordId = 'test-record-id';
      mockCacheManager.del.mockResolvedValue(1);

      await service.invalidateRecordCache(recordId);

      expect(mockCacheManager.del).toHaveBeenCalledWith('record:test-record-id');
    });
  });

  describe('generateCountKey', () => {
    it('should generate count key with correct format', () => {
      const filters = { category: 'Rock', format: 'Vinyl' };

      const key = service.generateCountKey(filters);

      expect(key).toMatch(/^count:[a-f0-9]{32}$/);
    });
  });
});
