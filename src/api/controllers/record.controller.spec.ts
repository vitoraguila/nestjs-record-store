import { Test, TestingModule } from '@nestjs/testing';
import { RecordController } from './record.controller';
import { RecordServiceV2 } from '../../domain/services/record.service';
import { CreateRecordRequestDTO } from '../dtos/create-record.request.dto';
import { RecordCategory, RecordFormat } from '../schemas/record.enum';

describe('RecordController', () => {
  let recordController: RecordController;
  let recordService: RecordServiceV2;

  const mockRecordService = {
    create: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecordController],
      providers: [
        {
          provide: RecordServiceV2,
          useValue: mockRecordService,
        },
      ],
    }).compile();

    recordController = module.get<RecordController>(RecordController);
    recordService = module.get<RecordServiceV2>(RecordServiceV2);
  });

  it('should create a new record', async () => {
    const createRecordDto: CreateRecordRequestDTO = {
      artist: 'Test',
      album: 'Test Record',
      price: 100,
      qty: 10,
      format: RecordFormat.VINYL,
      category: RecordCategory.ALTERNATIVE,
    };

    const savedRecord = {
      _id: '1',
      artist: 'Test',
      album: 'Test Record',
      price: 100,
      qty: 10,
      format: 'Vinyl',
      category: 'Alternative',
    };

    mockRecordService.create.mockResolvedValue(savedRecord);

    const result = await recordController.create(createRecordDto);
    expect(result).toEqual(savedRecord);
    expect(mockRecordService.create).toHaveBeenCalledWith(createRecordDto);
  });

  it('should return paginated records', async () => {
    const paginatedResult = {
      data: [
        { _id: '1', artist: 'Artist 1', album: 'Album 1', price: 100, qty: 10 },
        { _id: '2', artist: 'Artist 2', album: 'Album 2', price: 200, qty: 20 },
      ],
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
    };

    mockRecordService.findAll.mockResolvedValue(paginatedResult);

    const result = await recordController.findAll();
    expect(result).toEqual(paginatedResult);
    expect(mockRecordService.findAll).toHaveBeenCalledWith({
      q: undefined,
      artist: undefined,
      album: undefined,
      format: undefined,
      category: undefined,
      page: 1,
      limit: 20,
    });
  });
});
