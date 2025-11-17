import { Injectable, Inject } from '@nestjs/common';
import {
  OrderNotFoundException,
  RecordNotFoundException,
  InsufficientStockException,
  InvalidOrderStatusException,
} from '../../shared/exceptions';
import { Order } from '../../api/schemas/order.schema';
import { CreateOrderRequestDTO } from '../../api/dtos/create-order.request.dto';
import { OrderRepository } from '../../repositories/interfaces/order-repository.interface';
import { RecordRepository } from '../../repositories/interfaces/record-repository.interface';
import { CacheAdapter } from '../../adapters/interfaces/cache-adapter.interface';
import { PaginatedResult } from './record.service';
import { ORDER_REPOSITORY, RECORD_REPOSITORY, CACHE_ADAPTER } from '../../repositories/repository.module';

@Injectable()
export class OrderServiceV2 {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
    @Inject(RECORD_REPOSITORY)
    private readonly recordRepository: RecordRepository,
    @Inject(CACHE_ADAPTER) private readonly cacheAdapter: CacheAdapter,
  ) {}

  async create(createOrderDto: CreateOrderRequestDTO): Promise<Order> {
    const orderData: any = {
      customerName: createOrderDto.customerName,
      customerEmail: createOrderDto.customerEmail,
      items: [],
      totalAmount: 0,
      status: 'pending',
    };

    let totalAmount = 0;

    // Process each item
    for (const item of createOrderDto.items) {
      const record = await this.recordRepository.findById(item.recordId);
      if (!record) {
        throw new RecordNotFoundException(item.recordId);
      }

      if (record.qty < item.quantity) {
        throw new InsufficientStockException(`${record.artist} - ${record.album}`, item.quantity, record.qty);
      }

      const itemTotal = record.price * item.quantity;
      totalAmount += itemTotal;

      orderData.items.push({
        recordId: item.recordId,
        quantity: item.quantity,
        price: record.price,
      });

      // Update record stock
      await this.recordRepository.update(item.recordId, {
        qty: record.qty - item.quantity,
      });
    }

    orderData.totalAmount = totalAmount;

    const order = await this.orderRepository.create(orderData);

    // Invalidate caches
    await this.cacheAdapter.invalidatePattern('orders:*');
    await this.cacheAdapter.invalidatePattern('records:*');

    return order;
  }

  async findAll(page = 1, limit = 20): Promise<PaginatedResult<Order>> {
    const cacheKey = this.cacheAdapter.generateKey('orders', { page, limit });

    // Try cache first
    const cached = await this.cacheAdapter.get<PaginatedResult<Order>>(cacheKey);
    if (cached) {
      return cached;
    }

    const result = await this.orderRepository.findAll({}, page, Math.min(limit, 100));

    // Cache the result
    await this.cacheAdapter.set(cacheKey, result, 300);

    return result;
  }

  async findById(id: string): Promise<Order> {
    const cacheKey = this.cacheAdapter.generateKey('order', { id });

    // Try cache first
    const cached = await this.cacheAdapter.get<Order>(cacheKey);
    if (cached) {
      return cached;
    }

    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new OrderNotFoundException(id);
    }

    // Cache the order
    await this.cacheAdapter.set(cacheKey, order, 600);

    return order;
  }

  async updateStatus(id: string, status: string): Promise<Order> {
    const validStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      throw new InvalidOrderStatusException(status, validStatuses);
    }

    const order = await this.orderRepository.updateStatus(id, status);
    if (!order) {
      throw new OrderNotFoundException(id);
    }

    // Invalidate caches
    await this.cacheAdapter.invalidatePattern('orders:*');
    await this.cacheAdapter.del(this.cacheAdapter.generateKey('order', { id }));

    return order;
  }

  async findByCustomerEmail(email: string): Promise<Order[]> {
    return this.orderRepository.findByCustomerEmail(email);
  }

  async findByStatus(status: string, page = 1, limit = 20): Promise<PaginatedResult<Order>> {
    return this.orderRepository.findByStatus(status, page, Math.min(limit, 100));
  }
}
