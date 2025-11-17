import { Controller, Get, Post, Body, Param, Query, Patch, ParseIntPipe } from '@nestjs/common';
import { OrderServiceV2 } from '../../domain/services/order.service';
import { CreateOrderRequestDTO } from '../dtos/create-order.request.dto';
import {
  CreateOrderDecorators,
  GetOrdersDecorators,
  GetOrderByIdDecorators,
  UpdateOrderStatusDecorators,
} from '../decorators/order.decorators';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderServiceV2) {}

  @Post()
  @CreateOrderDecorators()
  async create(@Body() createOrderDto: CreateOrderRequestDTO) {
    return this.orderService.create(createOrderDto);
  }

  @Get()
  @GetOrdersDecorators()
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 20,
  ) {
    return this.orderService.findAll(page, limit);
  }

  @Get(':id')
  @GetOrderByIdDecorators()
  async findById(@Param('id') id: string) {
    return this.orderService.findById(id);
  }

  @Patch(':id/status')
  @UpdateOrderStatusDecorators()
  async updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.orderService.updateStatus(id, status);
  }
}
