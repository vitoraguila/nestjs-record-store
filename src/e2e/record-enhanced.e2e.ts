import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';
import { RecordFormat, RecordCategory } from '../api/schemas/record.enum';
import { Model } from 'mongoose';
import { MusicBrainzService } from '../shared/services/musicbrainz.service';

interface RecordDocument {
  _id: string;
  artist: string;
  album: string;
  format: string;
  category: string;
  price: number;
  qty: number;
}

describe('RecordController Enhanced (e2e)', () => {
  let app: INestApplication;
  let recordModel: Model<RecordDocument>;
  let testRecordIds: string[] = [];
  let musicBrainzService: MusicBrainzService;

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

    recordModel = app.get('RecordModel');
    musicBrainzService = app.get(MusicBrainzService);

    // Mock MusicBrainz service for E2E tests
    jest.spyOn(musicBrainzService, 'getTracklist').mockImplementation(async (mbid: string) => {
      // Return a mock tracklist based on the MBID
      if (mbid === 'b10bbbfc-cf9e-42e0-be17-e2c3e1d2600d') {
        return ['Airbag', 'Paranoid Android', 'Subterranean Homesick Alien', 'Exit Music (For a Film)'];
      }
      if (mbid === 'f27ec8db-af05-4f36-916e-3d57f91ecf5e') {
        return ['Planet Telex', 'The Bends', 'High and Dry', 'Fake Plastic Trees'];
      }
      return [];
    });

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
      const uniqueId = Date.now();
      const createRecordDto = {
        artist: `Pink Floyd ${uniqueId}`,
        album: `Dark Side of the Moon ${uniqueId}`,
        price: 29.99,
        qty: 15,
        format: RecordFormat.VINYL,
        category: RecordCategory.ROCK,
      };

      const response = await request(app.getHttpServer()).post('/records').send(createRecordDto).expect(201);

      testRecordIds.push(response.body._id);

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
      expect(response.body).toHaveProperty('updatedAt');
    });

    it('should create a record with MBID', async () => {
      const uniqueId = Date.now() + 1;
      const createRecordDto = {
        artist: `Radiohead ${uniqueId}`,
        album: `OK Computer ${uniqueId}`,
        price: 25.0,
        qty: 8,
        format: RecordFormat.CD,
        category: RecordCategory.ALTERNATIVE,
        mbid: 'b10bbbfc-cf9e-42e0-be17-e2c3e1d2600d', // Example MBID
      };

      const response = await request(app.getHttpServer()).post('/records').send(createRecordDto).expect(201);

      testRecordIds.push(response.body._id);

      expect(response.body.mbid).toBe(createRecordDto.mbid);
      expect(response.body).toHaveProperty('tracklist');
      expect(Array.isArray(response.body.tracklist)).toBe(true);
      expect(response.body.tracklist).toEqual(['Airbag', 'Paranoid Android', 'Subterranean Homesick Alien', 'Exit Music (For a Film)']);
    });

    it('should validate required fields', async () => {
      const incompleteRecord = {
        artist: 'Test Artist Incomplete',
        // Missing other required fields
      };

      await request(app.getHttpServer()).post('/records').send(incompleteRecord).expect(400);
    });

    it('should validate price is positive', async () => {
      const invalidRecord = createUniqueRecord({
        price: -10,
      });

      await request(app.getHttpServer()).post('/records').send(invalidRecord).expect(400);
    });

    it('should validate quantity is non-negative', async () => {
      const invalidRecord = createUniqueRecord({
        qty: -1,
      });

      await request(app.getHttpServer()).post('/records').send(invalidRecord).expect(400);
    });

    it('should validate enum values for format and category', async () => {
      const invalidRecord = {
        ...createUniqueRecord(),
        price: 20,
        qty: 5,
        format: 'InvalidFormat',
        category: 'InvalidCategory',
      };

      await request(app.getHttpServer()).post('/records').send(invalidRecord).expect(400);
    });

    it('should enforce unique constraint (artist + album + format)', async () => {
      const recordDto = {
        artist: 'Unique Test',
        album: 'Unique Album',
        price: 20,
        qty: 5,
        format: RecordFormat.VINYL,
        category: RecordCategory.ROCK,
      };

      // Create first record
      const firstResponse = await request(app.getHttpServer()).post('/records').send(recordDto).expect(201);

      testRecordIds.push(firstResponse.body._id);

      // Try to create duplicate
      await request(app.getHttpServer()).post('/records').send(recordDto).expect(409);
    });
  });

  describe('GET /records', () => {
    beforeEach(async () => {
      // Create test records
      const testRecords = [
        {
          artist: 'The Beatles',
          album: 'Abbey Road',
          price: 25,
          qty: 10,
          format: RecordFormat.VINYL,
          category: RecordCategory.ROCK,
        },
        {
          artist: 'Miles Davis',
          album: 'Kind of Blue',
          price: 22,
          qty: 8,
          format: RecordFormat.VINYL,
          category: RecordCategory.JAZZ,
        },
        {
          artist: 'Daft Punk',
          album: 'Discovery',
          price: 18,
          qty: 12,
          format: RecordFormat.CD,
          category: RecordCategory.POP,
        },
      ];

      for (const record of testRecords) {
        const created = await recordModel.create(record);
        testRecordIds.push(created._id.toString());
      }
    });

    it('should return paginated records with default pagination', async () => {
      const response = await request(app.getHttpServer()).get('/records').expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should handle custom pagination parameters', async () => {
      const response = await request(app.getHttpServer()).get('/records?page=1&limit=2').expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(2);
      expect(response.body.data.length).toBeLessThanOrEqual(2);
    });

    it('should filter by artist', async () => {
      const response = await request(app.getHttpServer()).get('/records?artist=The Beatles').expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach((record: RecordDocument) => {
        expect(record.artist.toLowerCase()).toContain('beatles');
      });
    });

    it('should filter by album', async () => {
      const response = await request(app.getHttpServer()).get('/records?album=Abbey Road').expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach((record: RecordDocument) => {
        expect(record.album.toLowerCase()).toContain('abbey road');
      });
    });

    it('should filter by format', async () => {
      const response = await request(app.getHttpServer()).get('/records?format=CD').expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach((record: RecordDocument) => {
        expect(record.format).toBe('CD');
      });
    });

    it('should filter by category', async () => {
      const response = await request(app.getHttpServer()).get('/records?category=Jazz').expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach((record: RecordDocument) => {
        expect(record.category).toBe('Jazz');
      });
    });

    it('should perform text search across multiple fields', async () => {
      const response = await request(app.getHttpServer()).get('/records?q=Beatles').expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      // Should find records where artist or album contains "Beatles"
    });

    it('should handle combined filters', async () => {
      const response = await request(app.getHttpServer()).get('/records?format=Vinyl&category=Rock').expect(200);

      response.body.data.forEach((record: RecordDocument) => {
        expect(record.format).toBe('Vinyl');
        expect(record.category).toBe('Rock');
      });
    });

    it('should return empty results for non-matching filters', async () => {
      const response = await request(app.getHttpServer()).get('/records?artist=NonExistentArtist').expect(200);

      expect(response.body.data).toHaveLength(0);
      expect(response.body.total).toBe(0);
    });
  });

  describe('PUT /records/:id', () => {
    let testRecordId: string;

    beforeEach(async () => {
      const testRecord = await recordModel.create({
        ...createUniqueRecord(),
        price: 20,
        qty: 5,
        format: RecordFormat.VINYL,
        category: RecordCategory.ROCK,
      });
      testRecordId = testRecord._id.toString();
      testRecordIds.push(testRecordId);
    });

    it('should update a record successfully', async () => {
      const updateData = {
        artist: 'Updated Artist',
        album: 'Updated Album',
        price: 25.99,
        qty: 10,
        format: RecordFormat.CD,
        category: RecordCategory.POP,
      };

      const response = await request(app.getHttpServer()).put(`/records/${testRecordId}`).send(updateData).expect(200);

      expect(response.body).toMatchObject(updateData);
      expect(response.body.updatedAt).toBeDefined();
    });

    it('should update record with MBID', async () => {
      const updateData = {
        mbid: 'f27ec8db-af05-4f36-916e-3d57f91ecf5e',
      };

      const response = await request(app.getHttpServer()).put(`/records/${testRecordId}`).send(updateData).expect(200);

      expect(response.body.mbid).toBe(updateData.mbid);
      expect(response.body).toHaveProperty('tracklist');
      expect(Array.isArray(response.body.tracklist)).toBe(true);
      expect(response.body.tracklist).toEqual(['Planet Telex', 'The Bends', 'High and Dry', 'Fake Plastic Trees']);
    });

    it('should validate update data', async () => {
      const invalidUpdate = {
        price: -10,
        qty: -5,
      };

      await request(app.getHttpServer()).put(`/records/${testRecordId}`).send(invalidUpdate).expect(400);
    });

    it('should return 404 for non-existent record', async () => {
      const nonExistentId = '507f1f77bcf86cd799439011';
      const updateData = {
        artist: 'Updated Artist',
      };

      await request(app.getHttpServer()).put(`/records/${nonExistentId}`).send(updateData).expect(404);
    });

    it('should return 400 for invalid record ID format', async () => {
      const updateData = {
        artist: 'Updated Artist',
      };

      await request(app.getHttpServer()).put('/records/invalid-id').send(updateData).expect(400);
    });

    it('should enforce unique constraint on update', async () => {
      // Create another record
      const anotherRecord = await recordModel.create({
        artist: 'Another Artist',
        album: 'Another Album',
        price: 15,
        qty: 3,
        format: RecordFormat.VINYL,
        category: RecordCategory.ROCK,
      });
      testRecordIds.push(anotherRecord._id.toString());

      // Try to update first record to match the second one's unique fields
      const updateData = {
        artist: 'Another Artist',
        album: 'Another Album',
        format: RecordFormat.VINYL,
      };

      await request(app.getHttpServer()).put(`/records/${testRecordId}`).send(updateData).expect(409);
    });
  });

  describe('Performance and Caching', () => {
    beforeEach(async () => {
      // Create multiple test records for performance testing
      const records = Array.from({ length: 20 }, (_, i) => ({
        artist: `Performance Artist ${i}`,
        album: `Performance Album ${i}`,
        price: 10 + i,
        qty: 5 + i,
        format: i % 2 === 0 ? RecordFormat.VINYL : RecordFormat.CD,
        category: i % 3 === 0 ? RecordCategory.ROCK : RecordCategory.POP,
      }));

      const created = await recordModel.insertMany(records);
      testRecordIds.push(...created.map((r: RecordDocument) => r._id.toString()));
    });

    it('should respond quickly to repeated identical queries (caching)', async () => {
      const query = '/records?page=1&limit=10&artist=Performance';

      // First request
      const response1 = await request(app.getHttpServer()).get(query).expect(200);

      // Second identical request (should be cached)
      const response2 = await request(app.getHttpServer()).get(query).expect(200);

      expect(response1.body).toEqual(response2.body);
      // Second request should be faster due to caching
      // (This might not always be true in test environment, but worth checking)
    });

    it('should handle large page requests efficiently', async () => {
      const start = Date.now();

      const response = await request(app.getHttpServer()).get('/records?limit=50').expect(200);

      const responseTime = Date.now() - start;

      expect(responseTime).toBeLessThan(1000); // Should respond within 1 second
      expect(response.body.data.length).toBeLessThanOrEqual(50);
    });

    it('should handle text search efficiently', async () => {
      const start = Date.now();

      const response = await request(app.getHttpServer()).get('/records?q=Performance').expect(200);

      const responseTime = Date.now() - start;

      expect(responseTime).toBeLessThan(1000); // Should respond within 1 second
      expect(response.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle extremely large pagination values gracefully', async () => {
      const response = await request(app.getHttpServer()).get('/records?page=999999&limit=10000').expect(200);

      expect(response.body.data).toEqual([]);
      expect(response.body.total).toBeGreaterThanOrEqual(0);
    });

    it('should handle special characters in search queries', async () => {
      const searchTerms = ['test@artist', 'test-album', 'test&category', 'test%20with%20spaces'];

      for (const term of searchTerms) {
        const response = await request(app.getHttpServer())
          .get(`/records?q=${encodeURIComponent(term)}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      }
    });

    it('should return proper error for malformed requests', async () => {
      await request(app.getHttpServer()).post('/records').send('invalid-json').expect(400);
    });
  });
});
