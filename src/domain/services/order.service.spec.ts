import { Test, TestingModule } from '@nestjs/testing';
import { OrderServiceV2 } from './order.service';
import { OrderNotFoundException } from '../../shared/exceptions';
import { OrderStatus } from '../../api/schemas/order.enum';
import { ORDER_REPOSITORY } from '../../repositories/repository.module';

describe('OrderServiceV2', () => {
  let service: OrderServiceV2;
  let orderRepository: any;

  const mockOrderRepository = {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    updateStatus: jest.fn(),
  };

  const mockRecordRepository = {
    findById: jest.fn(),
    update: jest.fn(),
  };

  const mockCacheAdapter = {
    generateKey: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    invalidatePattern: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderServiceV2,
        {
          provide: ORDER_REPOSITORY,
          useValue: mockOrderRepository,
        },
        {
          provide: 'RECORD_REPOSITORY',
          useValue: mockRecordRepository,
        },
        {
          provide: 'CACHE_ADAPTER',
          useValue: mockCacheAdapter,
        },
      ],
    }).compile();

    service = module.get<OrderServiceV2>(OrderServiceV2);
    orderRepository = module.get(ORDER_REPOSITORY);

    jest.clearAllMocks();
  });

  describe('create', () => {
    const createOrderDto = {
      customerName: 'John Doe',
      customerEmail: 'john@example.com',
      items: [
        { recordId: '507f1f77bcf86cd799439011', quantity: 2, price: 25.99 },
        { recordId: '507f1f77bcf86cd799439012', quantity: 1, price: 19.99 },
      ],
    };

    it('should create an order successfully', async () => {
      const mockRecord1 = {
        _id: '507f1f77bcf86cd799439011',
        qty: 10,
        price: 25.99,
      };
      const mockRecord2 = {
        _id: '507f1f77bcf86cd799439012',
        qty: 5,
        price: 19.99,
      };

      const expectedOrder = {
        _id: '507f1f77bcf86cd799439020',
        ...createOrderDto,
        status: OrderStatus.PENDING,
        totalAmount: 71.97,
        createdAt: new Date(),
      };

      mockRecordRepository.findById
        .mockResolvedValueOnce(mockRecord1)
        .mockResolvedValueOnce(mockRecord2);
      mockRecordRepository.update.mockResolvedValue(mockRecord1);
      mockOrderRepository.create.mockResolvedValue(expectedOrder);

      const result = await service.create(createOrderDto);

      expect(mockRecordRepository.findById).toHaveBeenCalledWith('507f1f77bcf86cd799439011');
      expect(mockRecordRepository.findById).toHaveBeenCalledWith('507f1f77bcf86cd799439012');
      expect(mockOrderRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        customerName: createOrderDto.customerName,
        customerEmail: createOrderDto.customerEmail,
        items: createOrderDto.items,
        totalAmount: 71.97,
      }));
      expect(result).toEqual(expectedOrder);
    });

    it('should handle repository errors', async () => {
      const mockRecord = { _id: '507f1f77bcf86cd799439011', qty: 10 };
      mockRecordRepository.findById.mockResolvedValue(mockRecord);
      mockRecordRepository.update.mockResolvedValue(mockRecord);
      mockOrderRepository.create.mockRejectedValue(new Error('Repository error'));

      await expect(service.create(createOrderDto)).rejects.toThrow('Repository error');
    });
  });

  describe('findAll', () => {
    const mockPaginatedResult = {
      data: [
        {
          _id: '507f1f77bcf86cd799439020',
          customerName: 'John Doe',
          customerEmail: 'john@example.com',
          status: OrderStatus.PENDING,
          totalAmount: 71.97,
        },
        {
          _id: '507f1f77bcf86cd799439021',
          customerName: 'Jane Smith',
          customerEmail: 'jane@example.com',
          status: OrderStatus.SHIPPED,
          totalAmount: 45.98,
        },
      ],
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
    };

    it('should return paginated orders with default parameters', async () => {
      mockCacheAdapter.generateKey.mockReturnValue('orders:cache-key');
      mockCacheAdapter.get.mockResolvedValue(null);
      mockOrderRepository.findAll.mockResolvedValue(mockPaginatedResult);
      mockCacheAdapter.set.mockResolvedValue(undefined);

      const result = await service.findAll();

      expect(mockCacheAdapter.generateKey).toHaveBeenCalledWith('orders', { page: 1, limit: 20 });
      expect(mockOrderRepository.findAll).toHaveBeenCalledWith({}, 1, 20);
      expect(mockCacheAdapter.set).toHaveBeenCalledWith('orders:cache-key', mockPaginatedResult, 300);
      expect(result).toEqual(mockPaginatedResult);
    });

    it('should return paginated orders with custom parameters', async () => {
      mockCacheAdapter.generateKey.mockReturnValue('orders:cache-key-2');
      mockCacheAdapter.get.mockResolvedValue(null);
      mockOrderRepository.findAll.mockResolvedValue(mockPaginatedResult);
      mockCacheAdapter.set.mockResolvedValue(undefined);

      const result = await service.findAll(2, 10);

      expect(mockCacheAdapter.generateKey).toHaveBeenCalledWith('orders', { page: 2, limit: 10 });
      expect(mockOrderRepository.findAll).toHaveBeenCalledWith({}, 2, 10);
      expect(result).toEqual(mockPaginatedResult);
    });

    it('should handle repository errors', async () => {
      mockCacheAdapter.generateKey.mockReturnValue('orders:cache-key');
      mockCacheAdapter.get.mockResolvedValue(null);
      mockOrderRepository.findAll.mockRejectedValue(new Error('Repository error'));

      await expect(service.findAll()).rejects.toThrow('Repository error');
    });
  });

  describe('findById', () => {
    const orderId = '507f1f77bcf86cd799439020';
    const mockOrder = {
      _id: orderId,
      customerName: 'John Doe',
      customerEmail: 'john@example.com',
      status: OrderStatus.PENDING,
      totalAmount: 71.97,
      items: [
        { recordId: '507f1f77bcf86cd799439011', quantity: 2, price: 25.99 },
      ],
    };

    it('should return order when found', async () => {
      mockCacheAdapter.generateKey.mockReturnValue('order:cache-key');
      mockCacheAdapter.get.mockResolvedValue(null);
      mockOrderRepository.findById.mockResolvedValue(mockOrder);
      mockCacheAdapter.set.mockResolvedValue(undefined);

      const result = await service.findById(orderId);

      expect(mockCacheAdapter.generateKey).toHaveBeenCalledWith('order', { id: orderId });
      expect(mockOrderRepository.findById).toHaveBeenCalledWith(orderId);
      expect(mockCacheAdapter.set).toHaveBeenCalledWith('order:cache-key', mockOrder, 600);
      expect(result).toEqual(mockOrder);
    });

    it('should throw OrderNotFoundException when order not found', async () => {
      mockCacheAdapter.generateKey.mockReturnValue('order:cache-key');
      mockCacheAdapter.get.mockResolvedValue(null);
      mockOrderRepository.findById.mockResolvedValue(null);

      await expect(service.findById(orderId)).rejects.toThrow(OrderNotFoundException);
      expect(mockOrderRepository.findById).toHaveBeenCalledWith(orderId);
    });

    it('should handle repository errors', async () => {
      mockCacheAdapter.generateKey.mockReturnValue('order:cache-key');
      mockCacheAdapter.get.mockResolvedValue(null);
      mockOrderRepository.findById.mockRejectedValue(new Error('Repository error'));

      await expect(service.findById(orderId)).rejects.toThrow('Repository error');
    });
  });

  describe('updateStatus', () => {
    const orderId = '507f1f77bcf86cd799439020';
    const newStatus = OrderStatus.SHIPPED;
    const existingOrder = {
      _id: orderId,
      customerName: 'John Doe',
      status: OrderStatus.PENDING,
      totalAmount: 71.97,
    };
    const updatedOrder = {
      ...existingOrder,
      status: newStatus,
    };

    it('should update order status successfully', async () => {
      mockCacheAdapter.generateKey.mockReturnValue('order:cache-key');
      mockCacheAdapter.del.mockResolvedValue(undefined);
      mockCacheAdapter.invalidatePattern.mockResolvedValue(undefined);
      mockOrderRepository.updateStatus.mockResolvedValue(updatedOrder);

      const result = await service.updateStatus(orderId, newStatus);

      expect(mockOrderRepository.updateStatus).toHaveBeenCalledWith(orderId, newStatus);
      expect(mockCacheAdapter.invalidatePattern).toHaveBeenCalledWith('orders:*');
      expect(mockCacheAdapter.del).toHaveBeenCalledWith('order:cache-key');
      expect(result).toEqual(updatedOrder);
    });

    it('should throw OrderNotFoundException when order not found', async () => {
      mockOrderRepository.updateStatus.mockResolvedValue(null);

      await expect(service.updateStatus(orderId, newStatus)).rejects.toThrow(OrderNotFoundException);
      expect(mockOrderRepository.updateStatus).toHaveBeenCalledWith(orderId, newStatus);
    });

    it('should handle repository errors during status update', async () => {
      mockOrderRepository.updateStatus.mockRejectedValue(new Error('Repository error'));

      await expect(service.updateStatus(orderId, newStatus)).rejects.toThrow('Repository error');
    });

    it('should handle string status parameter', async () => {
      mockCacheAdapter.generateKey.mockReturnValue('order:cache-key');
      mockCacheAdapter.del.mockResolvedValue(undefined);
      mockCacheAdapter.invalidatePattern.mockResolvedValue(undefined);
      mockOrderRepository.updateStatus.mockResolvedValue(updatedOrder);

      const result = await service.updateStatus(orderId, 'shipped');

      expect(mockOrderRepository.updateStatus).toHaveBeenCalledWith(orderId, 'shipped');
      expect(result).toEqual(updatedOrder);
    });
  });
});