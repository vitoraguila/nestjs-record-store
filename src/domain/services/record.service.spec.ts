import { Test, TestingModule } from '@nestjs/testing';
import { RecordServiceV2 } from './record.service';
import { RecordNotFoundException, RecordAlreadyExistsException } from '../../shared/exceptions';
import { RecordFormat, RecordCategory } from '../../api/schemas/record.enum';
import { RECORD_REPOSITORY, CACHE_ADAPTER } from '../../repositories/repository.module';
import { MusicBrainzService } from '../../shared/services/musicbrainz.service';

describe('RecordServiceV2', () => {
  let service: RecordServiceV2;
  let recordRepository: any;
  let cacheAdapter: any;
  let musicBrainzService: any;

  const mockRecordRepository = {
    findByArtistAlbumFormat: jest.fn(),
    create: jest.fn(),
    searchByText: jest.fn(),
    findByFilters: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
  };

  const mockCacheAdapter = {
    generateKey: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    invalidatePattern: jest.fn(),
    del: jest.fn(),
  };

  const mockMusicBrainzService = {
    getTracklist: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecordServiceV2,
        {
          provide: RECORD_REPOSITORY,
          useValue: mockRecordRepository,
        },
        {
          provide: CACHE_ADAPTER,
          useValue: mockCacheAdapter,
        },
        {
          provide: MusicBrainzService,
          useValue: mockMusicBrainzService,
        },
      ],
    }).compile();

    service = module.get<RecordServiceV2>(RecordServiceV2);
    recordRepository = module.get(RECORD_REPOSITORY);
    cacheAdapter = module.get(CACHE_ADAPTER);
    musicBrainzService = module.get(MusicBrainzService);

    jest.clearAllMocks();
  });

  describe('create', () => {
    const createRecordDto = {
      artist: 'Test Artist',
      album: 'Test Album',
      format: RecordFormat.VINYL,
      category: RecordCategory.ALTERNATIVE,
      price: 100,
      qty: 10,
    };

    it('should create a record successfully', async () => {
      const expectedRecord = {
        _id: '507f1f77bcf86cd799439011',
        ...createRecordDto,
        tracklist: [],
      };

      recordRepository.findByArtistAlbumFormat.mockResolvedValue(null);
      recordRepository.create.mockResolvedValue(expectedRecord);
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.invalidatePattern.mockResolvedValue(true);
      cacheAdapter.set.mockResolvedValue(true);

      const result = await service.create(createRecordDto);

      expect(recordRepository.findByArtistAlbumFormat).toHaveBeenCalledWith(
        createRecordDto.artist,
        createRecordDto.album,
        createRecordDto.format,
      );
      expect(recordRepository.create).toHaveBeenCalledWith({ ...createRecordDto, tracklist: [] });
      expect(cacheAdapter.invalidatePattern).toHaveBeenCalledWith('records:*');
      expect(cacheAdapter.set).toHaveBeenCalledWith('record:507f1f77bcf86cd799439011', expectedRecord, 600);
      expect(result).toEqual(expectedRecord);
    });

    it('should throw RecordAlreadyExistsException when record exists', async () => {
      const existingRecord = { _id: '507f1f77bcf86cd799439011', ...createRecordDto };
      recordRepository.findByArtistAlbumFormat.mockResolvedValue(existingRecord);

      await expect(service.create(createRecordDto)).rejects.toThrow(RecordAlreadyExistsException);
    });

    it('should create record with tracklist when mbid is provided', async () => {
      const createRecordDtoWithMbid = { ...createRecordDto, mbid: 'test-mbid' };
      const expectedTracklist = ['Track 1', 'Track 2'];
      const expectedRecord = {
        _id: '507f1f77bcf86cd799439011',
        ...createRecordDtoWithMbid,
        tracklist: expectedTracklist,
      };

      recordRepository.findByArtistAlbumFormat.mockResolvedValue(null);
      musicBrainzService.getTracklist.mockResolvedValue(expectedTracklist);
      recordRepository.create.mockResolvedValue(expectedRecord);
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.invalidatePattern.mockResolvedValue(true);
      cacheAdapter.set.mockResolvedValue(true);

      const result = await service.create(createRecordDtoWithMbid);

      expect(musicBrainzService.getTracklist).toHaveBeenCalledWith('test-mbid');
      expect(recordRepository.create).toHaveBeenCalledWith({ ...createRecordDtoWithMbid, tracklist: expectedTracklist });
      expect(result).toEqual(expectedRecord);
    });

    it('should handle tracklist fetch failure gracefully', async () => {
      const createRecordDtoWithMbid = { ...createRecordDto, mbid: 'test-mbid' };
      const expectedRecord = {
        _id: '507f1f77bcf86cd799439011',
        ...createRecordDtoWithMbid,
        tracklist: [],
      };

      recordRepository.findByArtistAlbumFormat.mockResolvedValue(null);
      musicBrainzService.getTracklist.mockRejectedValue(new Error('API error'));
      recordRepository.create.mockResolvedValue(expectedRecord);
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.invalidatePattern.mockResolvedValue(true);
      cacheAdapter.set.mockResolvedValue(true);

      const result = await service.create(createRecordDtoWithMbid);

      expect(recordRepository.create).toHaveBeenCalledWith({ ...createRecordDtoWithMbid, tracklist: [] });
      expect(result).toEqual(expectedRecord);
    });
  });

  describe('findAll', () => {
    const mockPaginatedResult = {
      data: [
        { _id: '1', artist: 'Artist 1', album: 'Album 1', price: 100, qty: 10 },
        { _id: '2', artist: 'Artist 2', album: 'Album 2', price: 200, qty: 20 },
      ],
      total: 2,
      page: 1,
      limit: 10,
      totalPages: 1,
    };

    it('should return cached result when available', async () => {
      const searchParams = { page: 1, limit: 10 };
      cacheAdapter.generateKey.mockReturnValue('search:cache-key');
      cacheAdapter.get.mockResolvedValue(mockPaginatedResult);

      const result = await service.findAll(searchParams);

      expect(cacheAdapter.get).toHaveBeenCalledWith('search:cache-key');
      expect(result).toEqual(mockPaginatedResult);
    });

    it('should perform text search and cache result', async () => {
      const searchParams = { q: 'test', page: 1, limit: 10 };
      cacheAdapter.generateKey.mockReturnValue('search:cache-key');
      cacheAdapter.get.mockResolvedValue(null);
      recordRepository.searchByText.mockResolvedValue(mockPaginatedResult);
      cacheAdapter.set.mockResolvedValue(true);

      const result = await service.findAll(searchParams);

      expect(recordRepository.searchByText).toHaveBeenCalledWith('test', 1, 10);
      expect(cacheAdapter.set).toHaveBeenCalledWith('search:cache-key', mockPaginatedResult, 300);
      expect(result).toEqual(mockPaginatedResult);
    });

    it('should perform filter search when filters provided', async () => {
      const searchParams = { artist: 'Test Artist', page: 1, limit: 10 };
      cacheAdapter.generateKey.mockReturnValue('search:cache-key');
      cacheAdapter.get.mockResolvedValue(null);
      recordRepository.findByFilters.mockResolvedValue(mockPaginatedResult);
      cacheAdapter.set.mockResolvedValue(true);

      const result = await service.findAll(searchParams);

      expect(recordRepository.findByFilters).toHaveBeenCalledWith(
        { artist: 'Test Artist', album: undefined, format: undefined, category: undefined },
        1,
        10,
      );
      expect(result).toEqual(mockPaginatedResult);
    });

    it('should get all records when no filters provided', async () => {
      const searchParams = { page: 1, limit: 10 };
      cacheAdapter.generateKey.mockReturnValue('search:cache-key');
      cacheAdapter.get.mockResolvedValue(null);
      recordRepository.findAll.mockResolvedValue(mockPaginatedResult);
      cacheAdapter.set.mockResolvedValue(true);

      const result = await service.findAll(searchParams);

      expect(recordRepository.findAll).toHaveBeenCalledWith({}, 1, 10);
      expect(result).toEqual(mockPaginatedResult);
    });

    it('should limit maximum records per page to 100', async () => {
      const searchParams = { page: 1, limit: 150 };
      cacheAdapter.generateKey.mockReturnValue('search:cache-key');
      cacheAdapter.get.mockResolvedValue(null);
      recordRepository.findAll.mockResolvedValue(mockPaginatedResult);
      cacheAdapter.set.mockResolvedValue(true);

      await service.findAll(searchParams);

      expect(recordRepository.findAll).toHaveBeenCalledWith({}, 1, 100);
    });
  });

  describe('findById', () => {
    const recordId = '507f1f77bcf86cd799439011';
    const mockRecord = { _id: recordId, artist: 'Test Artist', album: 'Test Album' };

    it('should return cached record when available', async () => {
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.get.mockResolvedValue(mockRecord);

      const result = await service.findById(recordId);

      expect(cacheAdapter.get).toHaveBeenCalledWith('record:507f1f77bcf86cd799439011');
      expect(result).toEqual(mockRecord);
    });

    it('should fetch record from repository and cache it', async () => {
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.get.mockResolvedValue(null);
      recordRepository.findById.mockResolvedValue(mockRecord);
      cacheAdapter.set.mockResolvedValue(true);

      const result = await service.findById(recordId);

      expect(recordRepository.findById).toHaveBeenCalledWith(recordId);
      expect(cacheAdapter.set).toHaveBeenCalledWith('record:507f1f77bcf86cd799439011', mockRecord, 600);
      expect(result).toEqual(mockRecord);
    });

    it('should throw RecordNotFoundException when record not found', async () => {
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.get.mockResolvedValue(null);
      recordRepository.findById.mockResolvedValue(null);

      await expect(service.findById(recordId)).rejects.toThrow(RecordNotFoundException);
    });
  });

  describe('update', () => {
    const recordId = '507f1f77bcf86cd799439011';
    const existingRecord = {
      _id: recordId,
      artist: 'Existing Artist',
      album: 'Existing Album',
      format: RecordFormat.VINYL,
      mbid: 'existing-mbid',
    };
    const updateDto = { artist: 'Updated Artist', price: 150 };

    it('should update record successfully', async () => {
      const updatedRecord = { ...existingRecord, ...updateDto };
      
      recordRepository.findById.mockResolvedValue(existingRecord);
      recordRepository.findByArtistAlbumFormat.mockResolvedValue(null);
      recordRepository.update.mockResolvedValue(updatedRecord);
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.invalidatePattern.mockResolvedValue(true);
      cacheAdapter.del.mockResolvedValue(true);

      const result = await service.update(recordId, updateDto);

      expect(recordRepository.update).toHaveBeenCalledWith(recordId, updateDto);
      expect(cacheAdapter.invalidatePattern).toHaveBeenCalledWith('records:*');
      expect(cacheAdapter.del).toHaveBeenCalledWith('record:507f1f77bcf86cd799439011');
      expect(result).toEqual(updatedRecord);
    });

    it('should throw RecordNotFoundException when record not found', async () => {
      recordRepository.findById.mockResolvedValue(null);

      await expect(service.update(recordId, updateDto)).rejects.toThrow(RecordNotFoundException);
    });

    it('should check for duplicates when unique fields are updated', async () => {
      const updateDtoWithUniqueFields = {
        artist: 'New Artist',
        album: 'New Album',
        format: RecordFormat.CD,
      };
      const duplicateRecord = { _id: 'different-id', ...updateDtoWithUniqueFields };

      recordRepository.findById.mockResolvedValue(existingRecord);
      recordRepository.findByArtistAlbumFormat.mockResolvedValue(duplicateRecord);

      await expect(service.update(recordId, updateDtoWithUniqueFields)).rejects.toThrow(RecordAlreadyExistsException);
    });

    it('should update tracklist when mbid changes', async () => {
      const updateDtoWithNewMbid = { mbid: 'new-mbid' };
      const expectedTracklist = ['New Track 1', 'New Track 2'];
      const updatedRecord = { ...existingRecord, ...updateDtoWithNewMbid, tracklist: expectedTracklist };

      recordRepository.findById.mockResolvedValue(existingRecord);
      recordRepository.findByArtistAlbumFormat.mockResolvedValue(null);
      musicBrainzService.getTracklist.mockResolvedValue(expectedTracklist);
      recordRepository.update.mockResolvedValue(updatedRecord);
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.invalidatePattern.mockResolvedValue(true);
      cacheAdapter.del.mockResolvedValue(true);

      const result = await service.update(recordId, updateDtoWithNewMbid);

      expect(musicBrainzService.getTracklist).toHaveBeenCalledWith('new-mbid');
      expect(recordRepository.update).toHaveBeenCalledWith(recordId, {
        ...updateDtoWithNewMbid,
        tracklist: expectedTracklist,
      });
      expect(result).toEqual(updatedRecord);
    });

    it('should handle tracklist fetch failure when updating mbid', async () => {
      const updateDtoWithNewMbid = { mbid: 'new-mbid' };
      const updatedRecord = { ...existingRecord, ...updateDtoWithNewMbid, tracklist: [] };

      recordRepository.findById.mockResolvedValue(existingRecord);
      recordRepository.findByArtistAlbumFormat.mockResolvedValue(null);
      musicBrainzService.getTracklist.mockRejectedValue(new Error('API error'));
      recordRepository.update.mockResolvedValue(updatedRecord);
      cacheAdapter.generateKey.mockReturnValue('record:507f1f77bcf86cd799439011');
      cacheAdapter.invalidatePattern.mockResolvedValue(true);
      cacheAdapter.del.mockResolvedValue(true);

      const result = await service.update(recordId, updateDtoWithNewMbid);

      expect(recordRepository.update).toHaveBeenCalledWith(recordId, {
        ...updateDtoWithNewMbid,
        tracklist: [],
      });
      expect(result).toEqual(updatedRecord);
    });

    it('should throw RecordNotFoundException when update returns null', async () => {
      recordRepository.findById.mockResolvedValue(existingRecord);
      recordRepository.findByArtistAlbumFormat.mockResolvedValue(null);
      recordRepository.update.mockResolvedValue(null);

      await expect(service.update(recordId, updateDto)).rejects.toThrow(RecordNotFoundException);
    });
  });
});