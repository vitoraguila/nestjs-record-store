import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RecordController } from './controllers/record.controller';
import { OrderController } from './controllers/order.controller';
import { RecordSchema } from './schemas/record.schema';
import { OrderSchema } from './schemas/order.schema';
import { DomainModule } from '../domain/domain.module';
import { SharedModule } from '../shared/shared.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Record', schema: RecordSchema },
      { name: 'Order', schema: OrderSchema },
    ]),
    DomainModule,
    SharedModule,
  ],
  controllers: [RecordController, OrderController],
  providers: [],
})
export class RecordModule {}
