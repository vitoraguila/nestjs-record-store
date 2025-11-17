import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';
import { RecordFormat, RecordCategory } from '../api/schemas/record.enum';
import { Model } from 'mongoose';
import { GlobalExceptionFilter } from '../shared/filters/global-exception.filter';

interface RecordDocument {
  _id: string;
  artist: string;
  album: string;
  format: string;
  category: string;
  price: number;
  qty: number;
}

describe('RecordController with Testcontainers (e2e)', () => {
  let app: INestApplication;
  let recordModel: Model<RecordDocument>;
  let testRecordIds: string[] = [];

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
    // Test containers are already set up by jest.setup.ts
    console.log('🧪 Using MongoDB at:', process.env.MONGO_URL);
    console.log('🧪 Using Redis at:', `${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Set up the same validation pipe and exception filter as in main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        disableErrorMessages: false,
      }),
    );

    app.useGlobalFilters(new GlobalExceptionFilter());

    recordModel = app.get('RecordModel');
    await app.init();
  });

  afterEach(async () => {
    // Clean up test records
    if (testRecordIds.length > 0) {
      await recordModel.deleteMany({ _id: { $in: testRecordIds } });
      testRecordIds = [];
    }
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /records', () => {
    it('should create a record with all required fields', async () => {
      const createRecordDto = createUniqueRecord({
        artist: 'Testcontainers Band',
        album: 'Container Music',
        price: 29.99,
        qty: 15,
      });

      const response = await request(app.getHttpServer()).post('/records').send(createRecordDto).expect(201);

      testRecordIds.push(response.body._id);

      expect(response.body).toMatchObject({
        artist: 'Testcontainers Band',
        album: 'Container Music',
        price: 29.99,
        qty: 15,
        format: 'Vinyl',
        category: 'Rock',
      });
      expect(response.body).toHaveProperty('_id');
      expect(response.body).toHaveProperty('createdAt');
      expect(response.body).toHaveProperty('updatedAt');
    });

    it('should validate required fields', async () => {
      const incompleteRecord = {
        artist: 'Test Artist Incomplete',
        // Missing other required fields
      };

      await request(app.getHttpServer()).post('/records').send(incompleteRecord).expect(400);
    });

    it('should enforce unique constraint', async () => {
      const recordDto = createUniqueRecord({
        artist: 'Unique Test',
        album: 'Unique Album',
        format: RecordFormat.VINYL,
      });

      // Create first record
      const firstResponse = await request(app.getHttpServer()).post('/records').send(recordDto).expect(201);

      testRecordIds.push(firstResponse.body._id);

      // Try to create duplicate
      await request(app.getHttpServer()).post('/records').send(recordDto).expect(409);
    });
  });

  describe('GET /records', () => {
    beforeEach(async () => {
      // Create test records directly in database
      const testRecords = [
        createUniqueRecord({
          artist: 'The Beatles',
          album: 'Abbey Road',
          format: RecordFormat.VINYL,
          category: RecordCategory.ROCK,
        }),
        createUniqueRecord({
          artist: 'Miles Davis',
          album: 'Kind of Blue',
          format: RecordFormat.VINYL,
          category: RecordCategory.JAZZ,
        }),
      ];

      const created = await recordModel.insertMany(testRecords);
      testRecordIds.push(...created.map((r: any) => r._id.toString()));
    });

    it('should return paginated records', async () => {
      const response = await request(app.getHttpServer()).get('/records').expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter by artist', async () => {
      const response = await request(app.getHttpServer()).get('/records?artist=Beatles').expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach((record: RecordDocument) => {
        expect(record.artist.toLowerCase()).toContain('beatles');
      });
    });

    it('should handle pagination', async () => {
      const response = await request(app.getHttpServer()).get('/records?page=1&limit=1').expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(1);
      expect(response.body.data.length).toBeLessThanOrEqual(1);
    });
  });

  describe('Error Handling', () => {
    it('should return 400 for invalid record ID format', async () => {
      await request(app.getHttpServer()).put('/records/invalid-id').send({ artist: 'Updated Artist' }).expect(400);
    });

    it('should return 404 for non-existent record', async () => {
      const nonExistentId = '507f1f77bcf86cd799439011';

      await request(app.getHttpServer())
        .put(`/records/${nonExistentId}`)
        .send({ artist: 'Updated Artist' })
        .expect(404);
    });
  });
});
