import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order } from '../../api/schemas/order.schema';
import { OrderRepository } from '../interfaces/order-repository.interface';

@Injectable()
export class MongoDbOrderRepository implements OrderRepository {
  constructor(@InjectModel('Order') private readonly orderModel: Model<Order>) {}

  async create(data: Partial<Order>): Promise<Order> {
    const order = await this.orderModel.create(data);
    return order.toObject();
  }

  async findById(id: string): Promise<Order | null> {
    const order = await this.orderModel.findById(id).populate('items.recordId').lean();
    return order as Order | null;
  }

  async findAll(
    filters: Record<string, any> = {},
    page = 1,
    limit = 10,
  ): Promise<{
    data: Order[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;
    const maxLimit = Math.min(limit, 100);

    const [data, total] = await Promise.all([
      this.orderModel.find(filters).populate('items.recordId').skip(skip).limit(maxLimit).lean(),
      this.orderModel.countDocuments(filters),
    ]);

    return {
      data: data as Order[],
      total,
      page,
      limit: maxLimit,
      totalPages: Math.ceil(total / maxLimit),
    };
  }

  async update(id: string, data: Partial<Order>): Promise<Order | null> {
    const order = await this.orderModel.findByIdAndUpdate(id, data, { new: true }).lean();
    return order as Order | null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.orderModel.findByIdAndDelete(id);
    return !!result;
  }

  async count(filters: Record<string, any> = {}): Promise<number> {
    return this.orderModel.countDocuments(filters);
  }

  async findByCustomerEmail(email: string): Promise<Order[]> {
    const orders = await this.orderModel.find({ customerEmail: email }).lean();
    return orders as Order[];
  }

  async findByStatus(
    status: string,
    page = 1,
    limit = 10,
  ): Promise<{
    data: Order[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.findAll({ status }, page, limit);
  }

  async updateStatus(id: string, status: string): Promise<Order | null> {
    return this.update(id, { status });
  }
}
