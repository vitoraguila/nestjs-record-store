import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { MongoDbRecordRepository } from './mongodb-record.repository';
import { RecordFormat, RecordCategory } from '../../api/schemas/record.enum';

describe('MongoDbRecordRepository', () => {
  let repository: MongoDbRecordRepository;
  let mockRecordModel: any;

  const mockRecord = {
    _id: '507f1f77bcf86cd799439011',
    artist: 'Test Artist',
    album: 'Test Album',
    format: RecordFormat.VINYL,
    category: RecordCategory.ALTERNATIVE,
    price: 100,
    qty: 10,
    toObject: jest.fn().mockReturnThis(),
  };

  beforeEach(async () => {
    mockRecordModel = {
      create: jest.fn(),
      findById: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      findByIdAndDelete: jest.fn(),
      countDocuments: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MongoDbRecordRepository,
        {
          provide: getModelToken('Record'),
          useValue: mockRecordModel,
        },
      ],
    }).compile();

    repository = module.get<MongoDbRecordRepository>(MongoDbRecordRepository);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a record and return object', async () => {
      const recordData = {
        artist: 'Test Artist',
        album: 'Test Album',
        format: RecordFormat.VINYL,
        price: 100,
        qty: 10,
      };

      mockRecordModel.create.mockResolvedValue(mockRecord);

      const result = await repository.create(recordData);

      expect(mockRecordModel.create).toHaveBeenCalledWith(recordData);
      expect(mockRecord.toObject).toHaveBeenCalled();
      expect(result).toEqual(mockRecord);
    });
  });

  describe('findById', () => {
    it('should find record by id', async () => {
      const recordId = '507f1f77bcf86cd799439011';
      const leanMock = jest.fn().mockResolvedValue(mockRecord);
      mockRecordModel.findById.mockReturnValue({ lean: leanMock });

      const result = await repository.findById(recordId);

      expect(mockRecordModel.findById).toHaveBeenCalledWith(recordId);
      expect(leanMock).toHaveBeenCalled();
      expect(result).toEqual(mockRecord);
    });

    it('should return null when record not found', async () => {
      const recordId = '507f1f77bcf86cd799439011';
      const leanMock = jest.fn().mockResolvedValue(null);
      mockRecordModel.findById.mockReturnValue({ lean: leanMock });

      const result = await repository.findById(recordId);

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return paginated records with default parameters', async () => {
      const records = [mockRecord];
      const total = 1;

      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue(records);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(total);

      const result = await repository.findAll();

      expect(mockRecordModel.find).toHaveBeenCalledWith({});
      expect(skipMock).toHaveBeenCalledWith(0);
      expect(limitMock).toHaveBeenCalledWith(10);
      expect(mockRecordModel.countDocuments).toHaveBeenCalledWith({});
      expect(result).toEqual({
        data: records,
        total,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should limit maximum records per page to 100', async () => {
      const records = [mockRecord];
      const total = 1;

      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue(records);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(total);

      await repository.findAll({}, 1, 150);

      expect(limitMock).toHaveBeenCalledWith(100);
    });

    it('should apply filters correctly', async () => {
      const filters = { artist: 'Test Artist' };
      const records = [mockRecord];
      
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue(records);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(1);

      await repository.findAll(filters, 2, 5);

      expect(mockRecordModel.find).toHaveBeenCalledWith(filters);
      expect(skipMock).toHaveBeenCalledWith(5);
      expect(limitMock).toHaveBeenCalledWith(5);
    });
  });

  describe('update', () => {
    it('should update record and return updated document', async () => {
      const recordId = '507f1f77bcf86cd799439011';
      const updateData = { price: 150 };
      const updatedRecord = { ...mockRecord, ...updateData };

      const leanMock = jest.fn().mockResolvedValue(updatedRecord);
      mockRecordModel.findByIdAndUpdate.mockReturnValue({ lean: leanMock });

      const result = await repository.update(recordId, updateData);

      expect(mockRecordModel.findByIdAndUpdate).toHaveBeenCalledWith(recordId, updateData, { new: true });
      expect(leanMock).toHaveBeenCalled();
      expect(result).toEqual(updatedRecord);
    });

    it('should return null when record not found', async () => {
      const recordId = '507f1f77bcf86cd799439011';
      const updateData = { price: 150 };

      const leanMock = jest.fn().mockResolvedValue(null);
      mockRecordModel.findByIdAndUpdate.mockReturnValue({ lean: leanMock });

      const result = await repository.update(recordId, updateData);

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete record and return true', async () => {
      const recordId = '507f1f77bcf86cd799439011';
      mockRecordModel.findByIdAndDelete.mockResolvedValue(mockRecord);

      const result = await repository.delete(recordId);

      expect(mockRecordModel.findByIdAndDelete).toHaveBeenCalledWith(recordId);
      expect(result).toBe(true);
    });

    it('should return false when record not found', async () => {
      const recordId = '507f1f77bcf86cd799439011';
      mockRecordModel.findByIdAndDelete.mockResolvedValue(null);

      const result = await repository.delete(recordId);

      expect(result).toBe(false);
    });
  });

  describe('count', () => {
    it('should count records with filters', async () => {
      const filters = { artist: 'Test Artist' };
      const count = 5;
      mockRecordModel.countDocuments.mockResolvedValue(count);

      const result = await repository.count(filters);

      expect(mockRecordModel.countDocuments).toHaveBeenCalledWith(filters);
      expect(result).toBe(count);
    });

    it('should count all records when no filters provided', async () => {
      const count = 10;
      mockRecordModel.countDocuments.mockResolvedValue(count);

      const result = await repository.count();

      expect(mockRecordModel.countDocuments).toHaveBeenCalledWith({});
      expect(result).toBe(count);
    });
  });

  describe('findByArtistAlbumFormat', () => {
    it('should find record by artist, album and format', async () => {
      const artist = 'Test Artist';
      const album = 'Test Album';
      const format = RecordFormat.VINYL;

      const leanMock = jest.fn().mockResolvedValue(mockRecord);
      mockRecordModel.findOne.mockReturnValue({ lean: leanMock });

      const result = await repository.findByArtistAlbumFormat(artist, album, format);

      expect(mockRecordModel.findOne).toHaveBeenCalledWith({ artist, album, format });
      expect(leanMock).toHaveBeenCalled();
      expect(result).toEqual(mockRecord);
    });

    it('should return null when record not found', async () => {
      const artist = 'Test Artist';
      const album = 'Test Album';
      const format = RecordFormat.VINYL;

      const leanMock = jest.fn().mockResolvedValue(null);
      mockRecordModel.findOne.mockReturnValue({ lean: leanMock });

      const result = await repository.findByArtistAlbumFormat(artist, album, format);

      expect(result).toBeNull();
    });
  });

  describe('searchByText', () => {
    it('should search records by text', async () => {
      const searchTerm = 'test search';
      const expectedFilters = { $text: { $search: searchTerm } };
      
      const mockResult = {
        data: [mockRecord],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue([mockRecord]);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(1);

      const result = await repository.searchByText(searchTerm, 1, 10);

      expect(mockRecordModel.find).toHaveBeenCalledWith(expectedFilters);
      expect(result).toEqual(mockResult);
    });
  });

  describe('findByFilters', () => {
    it('should find records by artist filter', async () => {
      const filters = { artist: 'Test Artist' };
      const expectedQuery = { artist: { $regex: 'Test Artist', $options: 'i' } };

      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue([mockRecord]);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(1);

      await repository.findByFilters(filters, 1, 10);

      expect(mockRecordModel.find).toHaveBeenCalledWith(expectedQuery);
    });

    it('should find records by album filter', async () => {
      const filters = { album: 'Test Album' };
      const expectedQuery = { album: { $regex: 'Test Album', $options: 'i' } };

      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue([mockRecord]);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(1);

      await repository.findByFilters(filters, 1, 10);

      expect(mockRecordModel.find).toHaveBeenCalledWith(expectedQuery);
    });

    it('should find records by exact format and category', async () => {
      const filters = { format: RecordFormat.VINYL, category: RecordCategory.ALTERNATIVE };
      const expectedQuery = { 
        format: RecordFormat.VINYL, 
        category: RecordCategory.ALTERNATIVE 
      };

      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue([mockRecord]);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(1);

      await repository.findByFilters(filters, 1, 10);

      expect(mockRecordModel.find).toHaveBeenCalledWith(expectedQuery);
    });

    it('should combine multiple filters correctly', async () => {
      const filters = { 
        artist: 'Test Artist',
        album: 'Test Album',
        format: RecordFormat.VINYL,
        category: RecordCategory.ALTERNATIVE 
      };
      const expectedQuery = {
        artist: { $regex: 'Test Artist', $options: 'i' },
        album: { $regex: 'Test Album', $options: 'i' },
        format: RecordFormat.VINYL,
        category: RecordCategory.ALTERNATIVE,
      };

      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue([mockRecord]);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(1);

      await repository.findByFilters(filters, 1, 10);

      expect(mockRecordModel.find).toHaveBeenCalledWith(expectedQuery);
    });

    it('should handle empty filters', async () => {
      const filters = {};
      const expectedQuery = {};

      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockReturnThis();
      const leanMock = jest.fn().mockResolvedValue([mockRecord]);
      
      mockRecordModel.find.mockReturnValue({
        skip: skipMock,
        limit: limitMock,
        lean: leanMock,
      });
      mockRecordModel.countDocuments.mockResolvedValue(1);

      await repository.findByFilters(filters, 1, 10);

      expect(mockRecordModel.find).toHaveBeenCalledWith(expectedQuery);
    });
  });
});