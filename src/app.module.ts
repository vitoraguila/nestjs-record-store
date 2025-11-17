import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { RecordModule } from './api/record.module';
import { RepositoryModule } from './repositories/repository.module';
import { MongooseModule } from '@nestjs/mongoose';
import { AppConfig } from './app.config';
import { HealthController } from './health/health.controller';
import * as redisStore from 'cache-manager-redis-store';

@Module({
  imports: [
    MongooseModule.forRoot(AppConfig.mongoUrl),
    CacheModule.register({
      store: redisStore,
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      ttl: 300,
      isGlobal: true,
    }),
    RepositoryModule,
    RecordModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
