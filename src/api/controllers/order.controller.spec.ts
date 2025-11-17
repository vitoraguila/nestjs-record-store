import { Test, TestingModule } from '@nestjs/testing';
import { OrderController } from './order.controller';
import { OrderServiceV2 } from '../../domain/services/order.service';
import { OrderStatus } from '../schemas/order.enum';

describe('OrderController', () => {
  let controller: OrderController;
  let orderService: any;

  const mockOrderService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    updateStatus: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [
        {
          provide: OrderServiceV2,
          useValue: mockOrderService,
        },
      ],
    }).compile();

    controller = module.get<OrderController>(OrderController);
    orderService = module.get<OrderServiceV2>(OrderServiceV2);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new order', async () => {
      const createOrderDto = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        items: [
          { recordId: '507f1f77bcf86cd799439011', quantity: 2, price: 25.99 },
        ],
      };

      const createdOrder = {
        _id: '507f1f77bcf86cd799439020',
        ...createOrderDto,
        status: OrderStatus.PENDING,
        totalAmount: 51.98,
        createdAt: new Date(),
      };

      mockOrderService.create.mockResolvedValue(createdOrder);

      const result = await controller.create(createOrderDto);

      expect(mockOrderService.create).toHaveBeenCalledWith(createOrderDto);
      expect(result).toEqual(createdOrder);
    });

    it('should handle service errors', async () => {
      const createOrderDto = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        items: [],
      };

      mockOrderService.create.mockRejectedValue(new Error('Service error'));

      await expect(controller.create(createOrderDto)).rejects.toThrow('Service error');
    });
  });

  describe('findAll', () => {
    it('should return paginated orders with default parameters', async () => {
      const paginatedResult = {
        data: [
          {
            _id: '507f1f77bcf86cd799439020',
            customerName: 'John Doe',
            customerEmail: 'john@example.com',
            status: OrderStatus.PENDING,
            totalAmount: 51.98,
          },
          {
            _id: '507f1f77bcf86cd799439021',
            customerName: 'Jane Smith',
            customerEmail: 'jane@example.com',
            status: OrderStatus.SHIPPED,
            totalAmount: 75.50,
          },
        ],
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      };

      mockOrderService.findAll.mockResolvedValue(paginatedResult);

      const result = await controller.findAll();

      expect(mockOrderService.findAll).toHaveBeenCalledWith(1, 20);
      expect(result).toEqual(paginatedResult);
    });

    it('should return paginated orders with custom parameters', async () => {
      const page = 2;
      const limit = 10;
      const paginatedResult = {
        data: [],
        total: 15,
        page: 2,
        limit: 10,
        totalPages: 2,
      };

      mockOrderService.findAll.mockResolvedValue(paginatedResult);

      const result = await controller.findAll(page, limit);

      expect(mockOrderService.findAll).toHaveBeenCalledWith(page, limit);
      expect(result).toEqual(paginatedResult);
    });

    it('should handle service errors', async () => {
      mockOrderService.findAll.mockRejectedValue(new Error('Service error'));

      await expect(controller.findAll()).rejects.toThrow('Service error');
    });
  });

  describe('findById', () => {
    it('should return order by id', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const order = {
        _id: orderId,
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        status: OrderStatus.PENDING,
        totalAmount: 51.98,
        items: [
          { recordId: '507f1f77bcf86cd799439011', quantity: 2, price: 25.99 },
        ],
        createdAt: new Date(),
      };

      mockOrderService.findById.mockResolvedValue(order);

      const result = await controller.findById(orderId);

      expect(mockOrderService.findById).toHaveBeenCalledWith(orderId);
      expect(result).toEqual(order);
    });

    it('should handle service errors', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      mockOrderService.findById.mockRejectedValue(new Error('Order not found'));

      await expect(controller.findById(orderId)).rejects.toThrow('Order not found');
    });
  });

  describe('updateStatus', () => {
    it('should update order status', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const newStatus = OrderStatus.SHIPPED;
      const updatedOrder = {
        _id: orderId,
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        status: newStatus,
        totalAmount: 51.98,
        items: [
          { recordId: '507f1f77bcf86cd799439011', quantity: 2, price: 25.99 },
        ],
      };

      mockOrderService.updateStatus.mockResolvedValue(updatedOrder);

      const result = await controller.updateStatus(orderId, newStatus);

      expect(mockOrderService.updateStatus).toHaveBeenCalledWith(orderId, newStatus);
      expect(result).toEqual(updatedOrder);
    });

    it('should handle string status values', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const newStatus = 'delivered';
      const updatedOrder = {
        _id: orderId,
        customerName: 'John Doe',
        status: 'delivered',
        totalAmount: 51.98,
      };

      mockOrderService.updateStatus.mockResolvedValue(updatedOrder);

      const result = await controller.updateStatus(orderId, newStatus);

      expect(mockOrderService.updateStatus).toHaveBeenCalledWith(orderId, newStatus);
      expect(result).toEqual(updatedOrder);
    });

    it('should handle service errors', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const newStatus = OrderStatus.CANCELLED;
      
      mockOrderService.updateStatus.mockRejectedValue(new Error('Order not found'));

      await expect(controller.updateStatus(orderId, newStatus)).rejects.toThrow('Order not found');
    });

    it('should handle validation errors', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const invalidStatus = 'invalid-status';
      
      mockOrderService.updateStatus.mockRejectedValue(new Error('Invalid status'));

      await expect(controller.updateStatus(orderId, invalidStatus)).rejects.toThrow('Invalid status');
    });
  });
});