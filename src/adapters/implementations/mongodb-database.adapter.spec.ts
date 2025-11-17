import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { MongoDbDatabaseAdapter } from './mongodb-database.adapter';

describe('MongoDbDatabaseAdapter', () => {
  let adapter: MongoDbDatabaseAdapter;
  let connection: any;

  beforeEach(async () => {
    connection = {
      readyState: 1,
      close: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MongoDbDatabaseAdapter,
        {
          provide: getConnectionToken(),
          useValue: connection,
        },
      ],
    }).compile();

    adapter = module.get<MongoDbDatabaseAdapter>(MongoDbDatabaseAdapter);
    jest.clearAllMocks();
  });

  describe('connect', () => {
    it('should succeed when connection is ready', async () => {
      connection.readyState = 1;

      await expect(adapter.connect()).resolves.toBeUndefined();
    });

    it('should throw error when connection is not ready (connecting)', async () => {
      connection.readyState = 2;

      await expect(adapter.connect()).rejects.toThrow('MongoDB connection is not ready');
    });

    it('should throw error when connection is disconnected', async () => {
      connection.readyState = 0;

      await expect(adapter.connect()).rejects.toThrow('MongoDB connection is not ready');
    });

    it('should throw error when connection is disconnecting', async () => {
      connection.readyState = 3;

      await expect(adapter.connect()).rejects.toThrow('MongoDB connection is not ready');
    });
  });

  describe('disconnect', () => {
    it('should close the connection', async () => {
      connection.close.mockResolvedValue(undefined);

      await adapter.disconnect();

      expect(connection.close).toHaveBeenCalled();
    });

    it('should handle connection close errors', async () => {
      connection.close.mockRejectedValue(new Error('Close error'));

      await expect(adapter.disconnect()).rejects.toThrow('Close error');
    });
  });

  describe('isConnected', () => {
    it('should return true when connection is ready', () => {
      connection.readyState = 1;

      const result = adapter.isConnected();

      expect(result).toBe(true);
    });

    it('should return false when connection is disconnected', () => {
      connection.readyState = 0;

      const result = adapter.isConnected();

      expect(result).toBe(false);
    });

    it('should return false when connection is connecting', () => {
      connection.readyState = 2;

      const result = adapter.isConnected();

      expect(result).toBe(false);
    });

    it('should return false when connection is disconnecting', () => {
      connection.readyState = 3;

      const result = adapter.isConnected();

      expect(result).toBe(false);
    });

    it('should return false for any other readyState', () => {
      connection.readyState = 99;

      const result = adapter.isConnected();

      expect(result).toBe(false);
    });
  });

  describe('getConnection', () => {
    it('should return the mongoose connection', () => {
      const result = adapter.getConnection();

      expect(result).toBe(connection);
    });

    it('should return connection with all properties', () => {
      const extendedConnection = {
        ...connection,
        db: { collection: jest.fn() },
        name: 'test-db',
        host: 'localhost',
        port: 27017,
      };

      const module = Test.createTestingModule({
        providers: [
          MongoDbDatabaseAdapter,
          {
            provide: getConnectionToken(),
            useValue: extendedConnection,
          },
        ],
      }).compile();

      const adapterWithExtended = module.then(m => m.get<MongoDbDatabaseAdapter>(MongoDbDatabaseAdapter));

      return adapterWithExtended.then(a => {
        const result = a.getConnection();
        expect(result).toEqual(extendedConnection);
      });
    });
  });
});