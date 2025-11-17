import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';

export function CreateOrderDecorators() {
  return applyDecorators(
    ApiOperation({ summary: 'Create a new order' }),
    ApiResponse({ status: 201, description: 'Order successfully created' }),
    ApiResponse({
      status: 400,
      description: 'Bad Request - Invalid data or insufficient stock',
    }),
    ApiResponse({ status: 404, description: 'Record not found' }),
  );
}

export function GetOrdersDecorators() {
  return applyDecorators(
    ApiOperation({ summary: 'Get orders with pagination' }),
    ApiResponse({
      status: 200,
      description: 'Paginated list of orders',
      schema: {
        type: 'object',
        properties: {
          data: {
            type: 'array',
            items: { $ref: '#/components/schemas/Order' },
          },
          total: { type: 'number' },
          page: { type: 'number' },
          limit: { type: 'number' },
          totalPages: { type: 'number' },
        },
      },
    }),
    ApiQuery({
      name: 'page',
      required: false,
      description: 'Page number (default: 1)',
      type: Number,
    }),
    ApiQuery({
      name: 'limit',
      required: false,
      description: 'Orders per page (default: 20, max: 100)',
      type: Number,
    }),
  );
}

export function GetOrderByIdDecorators() {
  return applyDecorators(
    ApiOperation({ summary: 'Get order by ID' }),
    ApiResponse({ status: 200, description: 'Order found successfully' }),
    ApiResponse({ status: 404, description: 'Order not found' }),
  );
}

export function UpdateOrderStatusDecorators() {
  return applyDecorators(
    ApiOperation({ summary: 'Update order status' }),
    ApiResponse({
      status: 200,
      description: 'Order status updated successfully',
    }),
    ApiResponse({ status: 400, description: 'Invalid status' }),
    ApiResponse({ status: 404, description: 'Order not found' }),
  );
}
