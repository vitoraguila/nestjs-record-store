import { Module } from '@nestjs/common';
import { RecordServiceV2 } from './services/record.service';
import { OrderServiceV2 } from './services/order.service';
import { RepositoryModule } from '../repositories/repository.module';
import { SharedModule } from '../shared/shared.module';

@Module({
  imports: [RepositoryModule, SharedModule],
  providers: [RecordServiceV2, OrderServiceV2],
  exports: [RecordServiceV2, OrderServiceV2],
})
export class DomainModule {}
