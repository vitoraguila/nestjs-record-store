import axios from 'axios';
import { Record } from './recordApi';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface OrderItem {
  recordId: string | Record;
  quantity: number;
  price: number;
}

export interface Order {
  _id: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderItem {
  recordId: string;
  quantity: number;
}

export interface CreateOrderData {
  customerName: string;
  customerEmail: string;
  items: CreateOrderItem[];
}

export interface OrdersResponse {
  data: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetOrdersParams {
  page?: number;
  limit?: number;
}

export class OrderAPI {
  static async getOrders(params: GetOrdersParams = {}): Promise<OrdersResponse> {
    const response = await axios.get(`${API_BASE}/orders`, { params });
    return response.data;
  }

  static async createOrder(data: CreateOrderData): Promise<Order> {
    const response = await axios.post(`${API_BASE}/orders`, data);
    return response.data;
  }

  static async getOrderById(id: string): Promise<Order> {
    const response = await axios.get(`${API_BASE}/orders/${id}`);
    return response.data;
  }

  static async updateOrderStatus(id: string, status: string): Promise<Order> {
    const response = await axios.patch(`${API_BASE}/orders/${id}/status`, { status });
    return response.data;
  }
}