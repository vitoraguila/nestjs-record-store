import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { MongoDbOrderRepository } from './mongodb-order.repository';
import { OrderStatus } from '../../api/schemas/order.enum';

describe('MongoDbOrderRepository', () => {
  let repository: MongoDbOrderRepository;
  let mockOrderModel: any;

  const mockOrder = {
    _id: '507f1f77bcf86cd799439020',
    customerName: 'John Doe',
    customerEmail: 'john@example.com',
    status: OrderStatus.PENDING,
    totalAmount: 71.97,
    items: [
      { recordId: '507f1f77bcf86cd799439011', quantity: 2, price: 25.99 },
    ],
    toObject: jest.fn().mockReturnThis(),
  };

  beforeEach(async () => {
    mockOrderModel = {
      create: jest.fn(),
      findById: jest.fn(),
      find: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      findByIdAndDelete: jest.fn(),
      countDocuments: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MongoDbOrderRepository,
        {
          provide: getModelToken('Order'),
          useValue: mockOrderModel,
        },
      ],
    }).compile();

    repository = module.get<MongoDbOrderRepository>(MongoDbOrderRepository);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an order and return object', async () => {
      const orderData = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        items: [{ recordId: '507f1f77bcf86cd799439011' as any, quantity: 2, price: 25.99 }],
      };

      mockOrderModel.create.mockResolvedValue(mockOrder);

      const result = await repository.create(orderData);

      expect(mockOrderModel.create).toHaveBeenCalledWith(orderData);
      expect(mockOrder.toObject).toHaveBeenCalled();
      expect(result).toEqual(mockOrder);
    });
  });

  describe('findById', () => {
    it('should find order by id with populated items', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const populateMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue(mockOrder);
      
      mockOrderModel.findById.mockReturnValue({
        populate: populateMock,
        lean: leanMock,
      });

      const result = await repository.findById(orderId);

      expect(mockOrderModel.findById).toHaveBeenCalledWith(orderId);
      expect(populateMock).toHaveBeenCalledWith('items.recordId');
      expect(leanMock).toHaveBeenCalled();
      expect(result).toEqual(mockOrder);
    });

    it('should return null when order not found', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const populateMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue(null);
      
      mockOrderModel.findById.mockReturnValue({
        populate: populateMock,
        lean: leanMock,
      });

      const result = await repository.findById(orderId);

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return paginated orders with default parameters', async () => {
      const orders = [mockOrder];
      const total = 1;

      const populateMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue(orders);
      
      mockOrderModel.find.mockReturnValue({
        populate: populateMock,
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockOrderModel.countDocuments.mockResolvedValue(total);

      const result = await repository.findAll();

      expect(mockOrderModel.find).toHaveBeenCalledWith({});
      expect(populateMock).toHaveBeenCalledWith('items.recordId');
      expect(skipMock).toHaveBeenCalledWith(0);
      expect(limitMock).toHaveBeenCalledWith(10);
      expect(mockOrderModel.countDocuments).toHaveBeenCalledWith({});
      expect(result).toEqual({
        data: orders,
        total,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should limit maximum orders per page to 100', async () => {
      const orders = [mockOrder];
      const total = 1;

      const populateMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue(orders);
      
      mockOrderModel.find.mockReturnValue({
        populate: populateMock,
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockOrderModel.countDocuments.mockResolvedValue(total);

      await repository.findAll({}, 1, 150);

      expect(limitMock).toHaveBeenCalledWith(100);
    });

    it('should apply filters correctly', async () => {
      const filters = { status: OrderStatus.PENDING };
      const orders = [mockOrder];
      
      const populateMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue(orders);
      
      mockOrderModel.find.mockReturnValue({
        populate: populateMock,
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockOrderModel.countDocuments.mockResolvedValue(1);

      await repository.findAll(filters, 2, 5);

      expect(mockOrderModel.find).toHaveBeenCalledWith(filters);
      expect(skipMock).toHaveBeenCalledWith(5);
      expect(limitMock).toHaveBeenCalledWith(5);
    });
  });

  describe('update', () => {
    it('should update order and return updated document', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const updateData = { status: OrderStatus.SHIPPED };
      const updatedOrder = { ...mockOrder, ...updateData };

      const leanMock = jest.fn().mockResolvedValue(updatedOrder);
      mockOrderModel.findByIdAndUpdate.mockReturnValue({ lean: leanMock });

      const result = await repository.update(orderId, updateData);

      expect(mockOrderModel.findByIdAndUpdate).toHaveBeenCalledWith(orderId, updateData, { new: true });
      expect(leanMock).toHaveBeenCalled();
      expect(result).toEqual(updatedOrder);
    });

    it('should return null when order not found', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const updateData = { status: OrderStatus.SHIPPED };

      const leanMock = jest.fn().mockResolvedValue(null);
      mockOrderModel.findByIdAndUpdate.mockReturnValue({ lean: leanMock });

      const result = await repository.update(orderId, updateData);

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete order and return true', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      mockOrderModel.findByIdAndDelete.mockResolvedValue(mockOrder);

      const result = await repository.delete(orderId);

      expect(mockOrderModel.findByIdAndDelete).toHaveBeenCalledWith(orderId);
      expect(result).toBe(true);
    });

    it('should return false when order not found', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      mockOrderModel.findByIdAndDelete.mockResolvedValue(null);

      const result = await repository.delete(orderId);

      expect(result).toBe(false);
    });
  });

  describe('count', () => {
    it('should count orders with filters', async () => {
      const filters = { status: OrderStatus.PENDING };
      const count = 5;
      mockOrderModel.countDocuments.mockResolvedValue(count);

      const result = await repository.count(filters);

      expect(mockOrderModel.countDocuments).toHaveBeenCalledWith(filters);
      expect(result).toBe(count);
    });

    it('should count all orders when no filters provided', async () => {
      const count = 10;
      mockOrderModel.countDocuments.mockResolvedValue(count);

      const result = await repository.count();

      expect(mockOrderModel.countDocuments).toHaveBeenCalledWith({});
      expect(result).toBe(count);
    });
  });

  describe('findByCustomerEmail', () => {
    it('should find orders by customer email', async () => {
      const email = 'john@example.com';
      const orders = [mockOrder];

      const leanMock = jest.fn().mockResolvedValue(orders);
      mockOrderModel.find.mockReturnValue({ lean: leanMock });

      const result = await repository.findByCustomerEmail(email);

      expect(mockOrderModel.find).toHaveBeenCalledWith({ customerEmail: email });
      expect(leanMock).toHaveBeenCalled();
      expect(result).toEqual(orders);
    });

    it('should return empty array when no orders found', async () => {
      const email = 'nonexistent@example.com';

      const leanMock = jest.fn().mockResolvedValue([]);
      mockOrderModel.find.mockReturnValue({ lean: leanMock });

      const result = await repository.findByCustomerEmail(email);

      expect(result).toEqual([]);
    });
  });

  describe('findByStatus', () => {
    it('should find orders by status with pagination', async () => {
      const status = OrderStatus.PENDING;
      const page = 1;
      const limit = 10;
      
      const populateMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue([mockOrder]);
      
      mockOrderModel.find.mockReturnValue({
        populate: populateMock,
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockOrderModel.countDocuments.mockResolvedValue(1);

      const result = await repository.findByStatus(status, page, limit);

      expect(mockOrderModel.find).toHaveBeenCalledWith({ status });
      expect(result).toEqual({
        data: [mockOrder],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should use default pagination parameters', async () => {
      const status = OrderStatus.SHIPPED;
      
      const populateMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue([]);
      
      mockOrderModel.find.mockReturnValue({
        populate: populateMock,
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockOrderModel.countDocuments.mockResolvedValue(0);

      await repository.findByStatus(status);

      expect(skipMock).toHaveBeenCalledWith(0);
      expect(limitMock).toHaveBeenCalledWith(10);
    });
  });

  describe('updateStatus', () => {
    it('should update order status', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const status = OrderStatus.SHIPPED;
      const updatedOrder = { ...mockOrder, status };

      const leanMock = jest.fn().mockResolvedValue(updatedOrder);
      mockOrderModel.findByIdAndUpdate.mockReturnValue({ lean: leanMock });

      const result = await repository.updateStatus(orderId, status);

      expect(mockOrderModel.findByIdAndUpdate).toHaveBeenCalledWith(orderId, { status }, { new: true });
      expect(result).toEqual(updatedOrder);
    });

    it('should return null when order not found', async () => {
      const orderId = '507f1f77bcf86cd799439020';
      const status = OrderStatus.SHIPPED;

      const leanMock = jest.fn().mockResolvedValue(null);
      mockOrderModel.findByIdAndUpdate.mockReturnValue({ lean: leanMock });

      const result = await repository.updateStatus(orderId, status);

      expect(result).toBeNull();
    });
  });
});