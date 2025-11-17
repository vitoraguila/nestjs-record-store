import { BaseRepository } from './base-repository.interface';
import { Order } from '../../api/schemas/order.schema';

export interface OrderRepository extends BaseRepository<Order> {
  findByCustomerEmail(email: string): Promise<Order[]>;
  findByStatus(
    status: string,
    page?: number,
    limit?: number,
  ): Promise<{
    data: Order[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  updateStatus(id: string, status: string): Promise<Order | null>;
}
