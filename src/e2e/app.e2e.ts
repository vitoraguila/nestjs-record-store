import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { createTestApp } from './app.factory';
import { RecordFormat, RecordCategory } from '../api/schemas/record.enum';

describe('App (e2e) with Testcontainers', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Check', () => {
    it('/records (GET) should work as basic health check', async () => {
      const response = await request(app.getHttpServer()).get('/records').expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
    });
  });

  describe('Records API', () => {
    it('/records (GET) should return paginated results', async () => {
      const response = await request(app.getHttpServer()).get('/records').expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('/records (POST) should create a new record', async () => {
      const createRecordDto = {
        artist: `Test Artist ${Date.now()}`,
        album: `Test Album ${Date.now()}`,
        price: 29.99,
        qty: 15,
        format: RecordFormat.VINYL,
        category: RecordCategory.ROCK,
      };

      const response = await request(app.getHttpServer()).post('/records').send(createRecordDto).expect(201);

      expect(response.body).toMatchObject({
        artist: createRecordDto.artist,
        album: createRecordDto.album,
        price: 29.99,
        qty: 15,
        format: 'Vinyl',
        category: 'Rock',
      });
      expect(response.body).toHaveProperty('_id');
      expect(response.body).toHaveProperty('createdAt');
    });
  });

  describe('Orders API', () => {
    it('/orders (GET) should return paginated orders', async () => {
      const response = await request(app.getHttpServer()).get('/orders').expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });
});
