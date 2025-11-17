import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';
import { RecordFormat, RecordCategory } from '../api/schemas/record.enum';

describe('RecordController (e2e)', () => {
  let app: INestApplication;
  let recordId: string;
  let recordModel;

  beforeEach(async () => {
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
    await app.init();
  });

  // Test to create a record
  it('should create a new record', async () => {
    const uniqueId = Date.now();
    const createRecordDto = {
      artist: `The Beatles ${uniqueId}`,
      album: `Abbey Road ${uniqueId}`,
      price: 25,
      qty: 10,
      format: RecordFormat.VINYL,
      category: RecordCategory.ROCK,
    };

    const response = await request(app.getHttpServer()).post('/records').send(createRecordDto).expect(201);

    recordId = response.body._id;
    expect(response.body).toHaveProperty('artist', createRecordDto.artist);
    expect(response.body).toHaveProperty('album', createRecordDto.album);
  });

  it('should create a new record and fetch it with filters', async () => {
    const uniqueId = Date.now();
    const createRecordDto = {
      artist: `The Fake Band ${uniqueId}`,
      album: `Fake Album ${uniqueId}`,
      price: 25,
      qty: 10,
      format: RecordFormat.VINYL,
      category: RecordCategory.ROCK,
    };

    const createResponse = await request(app.getHttpServer()).post('/records').send(createRecordDto).expect(201);

    recordId = createResponse.body._id;

    const response = await request(app.getHttpServer()).get(`/records?artist=${createRecordDto.artist}`).expect(200);
    expect(response.body.data.length).toBe(1);
    expect(response.body.data[0]).toHaveProperty('artist', createRecordDto.artist);
  });
  afterEach(async () => {
    if (recordId) {
      await recordModel.findByIdAndDelete(recordId);
    }
  });

  afterAll(async () => {
    await app.close();
  });
});
