import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RecordSchema } from '../api/schemas/record.schema';
import { OrderSchema } from '../api/schemas/order.schema';
import { MongoDbRecordRepository } from './implementations/mongodb-record.repository';
import { MongoDbOrderRepository } from './implementations/mongodb-order.repository';
import { RedisCacheAdapter } from '../adapters/implementations/redis-cache.adapter';
import { MongoDbDatabaseAdapter } from '../adapters/implementations/mongodb-database.adapter';

// Tokens for dependency injection
export const RECORD_REPOSITORY = 'RECORD_REPOSITORY';
export const ORDER_REPOSITORY = 'ORDER_REPOSITORY';
export const CACHE_ADAPTER = 'CACHE_ADAPTER';
export const DATABASE_ADAPTER = 'DATABASE_ADAPTER';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Record', schema: RecordSchema },
      { name: 'Order', schema: OrderSchema },
    ]),
  ],
  providers: [
    {
      provide: RECORD_REPOSITORY,
      useClass: MongoDbRecordRepository,
    },
    {
      provide: ORDER_REPOSITORY,
      useClass: MongoDbOrderRepository,
    },
    {
      provide: CACHE_ADAPTER,
      useClass: RedisCacheAdapter,
    },
    {
      provide: DATABASE_ADAPTER,
      useClass: MongoDbDatabaseAdapter,
    },
  ],
  exports: [RECORD_REPOSITORY, ORDER_REPOSITORY, CACHE_ADAPTER, DATABASE_ADAPTER],
})
export class RepositoryModule {}
