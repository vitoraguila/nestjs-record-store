import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';
import { RecordFormat, RecordCategory } from '../api/schemas/record.enum';
import { Model } from 'mongoose';

interface RecordDocument {
  _id: string;
  artist: string;
  album: string;
  format: string;
  category: string;
  price: number;
  qty: number;
}

interface OrderItemDocument {
  recordId: string;
  quantity: number;
  price: number;
}

interface OrderDocument {
  _id: string;
  customerName: string;
  customerEmail: string;
  items: OrderItemDocument[];
  totalAmount: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

describe('OrderController (e2e)', () => {
  let app: INestApplication;
  let orderModel: Model<OrderDocument>;
  let recordModel: Model<RecordDocument>;
  let testRecordId: string;
  let testOrderId: string;
  let testRecordData: any;

  const createUniqueRecord = (overrides = {}) => {
    const uniqueId = Date.now() + Math.floor(Math.random() * 1000);
    return {
      artist: `Test Artist ${uniqueId}`,
      album: `Test Album ${uniqueId}`,
      price: 25,
      qty: 10,
      format: RecordFormat.VINYL,
      category: RecordCategory.ROCK,
      ...overrides,
    };
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Set up the same validation pipe as in main.ts
    const { ValidationPipe } = await import('@nestjs/common');
    const { GlobalExceptionFilter } = await import('../shared/filters/global-exception.filter');

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        disableErrorMessages: false,
      }),
    );

    app.useGlobalFilters(new GlobalExceptionFilter());

    orderModel = app.get('OrderModel');
    recordModel = app.get('RecordModel');
    await app.init();

    // Create a test record for order testing
    testRecordData = createUniqueRecord({ price: 19.99 });
    const testRecord = await recordModel.create(testRecordData);
    testRecordId = testRecord._id.toString();
  });

  afterEach(async () => {
    if (testOrderId) {
      await orderModel.findByIdAndDelete(testOrderId);
      testOrderId = null;
    }
  });

  afterAll(async () => {
    if (testRecordId) {
      await recordModel.findByIdAndDelete(testRecordId);
    }
    await app.close();
  });

  describe('POST /orders', () => {
    it('should create a new order with valid data', async () => {
      const createOrderDto = {
        customerName: 'John Doe',
        customerEmail: 'john.doe@example.com',
        items: [
          {
            recordId: testRecordId,
            quantity: 2,
          },
        ],
      };

      const response = await request(app.getHttpServer()).post('/orders').send(createOrderDto).expect(201);

      testOrderId = response.body._id;

      expect(response.body).toHaveProperty('_id');
      expect(response.body.customerName).toBe('John Doe');
      expect(response.body.customerEmail).toBe('john.doe@example.com');
      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].quantity).toBe(2);
      expect(response.body.totalAmount).toBe(39.98); // 19.99 * 2
      expect(response.body.status).toBe('pending');
    });

    it('should validate required fields', async () => {
      const invalidOrderDto = {
        customerEmail: 'john.doe@example.com',
        // Missing customerName and items
      };

      await request(app.getHttpServer()).post('/orders').send(invalidOrderDto).expect(400);
    });

    it('should validate email format', async () => {
      const invalidOrderDto = {
        customerName: 'John Doe',
        customerEmail: 'invalid-email',
        items: [
          {
            recordId: testRecordId,
            quantity: 1,
          },
        ],
      };

      await request(app.getHttpServer()).post('/orders').send(invalidOrderDto).expect(400);
    });

    it('should validate item quantity is positive', async () => {
      const invalidOrderDto = {
        customerName: 'John Doe',
        customerEmail: 'john.doe@example.com',
        items: [
          {
            recordId: testRecordId,
            quantity: 0,
          },
        ],
      };

      await request(app.getHttpServer()).post('/orders').send(invalidOrderDto).expect(400);
    });

    it('should handle insufficient stock', async () => {
      const invalidOrderDto = {
        customerName: 'John Doe',
        customerEmail: 'john.doe@example.com',
        items: [
          {
            recordId: testRecordId,
            quantity: 100, // More than available stock (10)
          },
        ],
      };

      await request(app.getHttpServer()).post('/orders').send(invalidOrderDto).expect(400);
    });
  });

  describe('GET /orders', () => {
    beforeEach(async () => {
      // Create a test order
      const orderData = {
        customerName: 'Jane Doe',
        customerEmail: 'jane.doe@example.com',
        items: [
          {
            recordId: testRecordId,
            quantity: 1,
            price: 19.99,
          },
        ],
        totalAmount: 19.99,
        status: 'pending',
      };

      const testOrder = await orderModel.create(orderData);
      testOrderId = testOrder._id.toString();
    });

    it('should return paginated orders', async () => {
      const response = await request(app.getHttpServer()).get('/orders').expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should handle pagination parameters', async () => {
      const response = await request(app.getHttpServer()).get('/orders?page=1&limit=5').expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(5);
    });
  });

  describe('GET /orders/:id', () => {
    beforeEach(async () => {
      // Create a test order
      const orderData = {
        customerName: 'Bob Smith',
        customerEmail: 'bob.smith@example.com',
        items: [
          {
            recordId: testRecordId,
            quantity: 1,
            price: 19.99,
          },
        ],
        totalAmount: 19.99,
        status: 'confirmed',
      };

      const testOrder = await orderModel.create(orderData);
      testOrderId = testOrder._id.toString();
    });

    it('should return a specific order', async () => {
      const response = await request(app.getHttpServer()).get(`/orders/${testOrderId}`).expect(200);

      expect(response.body._id).toBe(testOrderId);
      expect(response.body.customerName).toBe('Bob Smith');
      expect(response.body.status).toBe('confirmed');
    });

    it('should return 404 for non-existent order', async () => {
      const nonExistentId = '507f1f77bcf86cd799439011';

      await request(app.getHttpServer()).get(`/orders/${nonExistentId}`).expect(404);
    });

    it('should return 400 for invalid order ID format', async () => {
      await request(app.getHttpServer()).get('/orders/invalid-id').expect(400);
    });
  });

  describe('PATCH /orders/:id/status', () => {
    beforeEach(async () => {
      // Create a test order
      const orderData = {
        customerName: 'Alice Johnson',
        customerEmail: 'alice.johnson@example.com',
        items: [
          {
            recordId: testRecordId,
            quantity: 1,
            price: 19.99,
          },
        ],
        totalAmount: 19.99,
        status: 'pending',
      };

      const testOrder = await orderModel.create(orderData);
      testOrderId = testOrder._id.toString();
    });

    it('should update order status successfully', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/orders/${testOrderId}/status`)
        .send({ status: 'confirmed' })
        .expect(200);

      expect(response.body.status).toBe('confirmed');
    });

    it('should validate status values', async () => {
      await request(app.getHttpServer())
        .patch(`/orders/${testOrderId}/status`)
        .send({ status: 'invalid-status' })
        .expect(400);
    });

    it('should return 404 for non-existent order', async () => {
      const nonExistentId = '507f1f77bcf86cd799439011';

      await request(app.getHttpServer())
        .patch(`/orders/${nonExistentId}/status`)
        .send({ status: 'confirmed' })
        .expect(404);
    });

    it('should allow all valid status transitions', async () => {
      const validStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

      for (const status of validStatuses) {
        const response = await request(app.getHttpServer())
          .patch(`/orders/${testOrderId}/status`)
          .send({ status })
          .expect(200);

        expect(response.body.status).toBe(status);
      }
    });
  });

  describe('Order Integration with Records', () => {
    it('should populate record details in order response', async () => {
      const createOrderDto = {
        customerName: 'Integration Test',
        customerEmail: 'integration@test.com',
        items: [
          {
            recordId: testRecordId,
            quantity: 1,
          },
        ],
      };

      const response = await request(app.getHttpServer()).post('/orders').send(createOrderDto).expect(201);

      testOrderId = response.body._id;

      // Get the order to check populated record details
      const getResponse = await request(app.getHttpServer()).get(`/orders/${testOrderId}`).expect(200);

      expect(getResponse.body.items[0].recordId).toHaveProperty('artist');
      expect(getResponse.body.items[0].recordId).toHaveProperty('album');
      expect(getResponse.body.items[0].recordId.artist).toBe(testRecordData.artist);
    });

    it('should update record stock when order is created', async () => {
      const originalRecord = await recordModel.findById(testRecordId);
      const originalQty = originalRecord.qty;

      const createOrderDto = {
        customerName: 'Stock Test',
        customerEmail: 'stock@test.com',
        items: [
          {
            recordId: testRecordId,
            quantity: 3,
          },
        ],
      };

      const response = await request(app.getHttpServer()).post('/orders').send(createOrderDto).expect(201);

      testOrderId = response.body._id;

      // Check that record stock was updated
      const updatedRecord = await recordModel.findById(testRecordId);
      expect(updatedRecord.qty).toBe(originalQty - 3);
    });
  });
});
