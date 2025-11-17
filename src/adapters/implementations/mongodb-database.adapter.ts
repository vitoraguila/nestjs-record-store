import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { DatabaseAdapter } from '../interfaces/database-adapter.interface';

@Injectable()
export class MongoDbDatabaseAdapter implements DatabaseAdapter {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async connect(): Promise<void> {
    // Mongoose handles connection automatically
    if (this.connection.readyState !== 1) {
      throw new Error('MongoDB connection is not ready');
    }
  }

  async disconnect(): Promise<void> {
    await this.connection.close();
  }

  isConnected(): boolean {
    return this.connection.readyState === 1;
  }

  getConnection(): Connection {
    return this.connection;
  }
}
