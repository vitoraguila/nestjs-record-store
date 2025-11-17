import { Injectable, Inject } from '@nestjs/common';
import { RecordNotFoundException, RecordAlreadyExistsException } from '../../shared/exceptions';
import { Record } from '../../api/schemas/record.schema';
import { CreateRecordRequestDTO } from '../../api/dtos/create-record.request.dto';
import { UpdateRecordRequestDTO } from '../../api/dtos/update-record.request.dto';
import { RecordRepository } from '../../repositories/interfaces/record-repository.interface';
import { CacheAdapter } from '../../adapters/interfaces/cache-adapter.interface';
import { MusicBrainzService } from '../../shared/services/musicbrainz.service';
import { RECORD_REPOSITORY, CACHE_ADAPTER } from '../../repositories/repository.module';

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FindAllRecordsParams {
  q?: string;
  artist?: string;
  album?: string;
  format?: string;
  category?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class RecordServiceV2 {
  constructor(
    @Inject(RECORD_REPOSITORY) private readonly recordRepository: RecordRepository,
    @Inject(CACHE_ADAPTER) private readonly cacheAdapter: CacheAdapter,
    private readonly musicBrainzService: MusicBrainzService,
  ) {}

  async create(createRecordDto: CreateRecordRequestDTO): Promise<Record> {
    // Check for duplicates
    const existingRecord = await this.recordRepository.findByArtistAlbumFormat(
      createRecordDto.artist,
      createRecordDto.album,
      createRecordDto.format,
    );

    if (existingRecord) {
      throw new RecordAlreadyExistsException(createRecordDto.artist, createRecordDto.album, createRecordDto.format);
    }

    // Fetch tracklist if MBID is provided
    let tracklist: string[] = [];
    if (createRecordDto.mbid) {
      try {
        tracklist = await this.musicBrainzService.getTracklist(createRecordDto.mbid);
      } catch (error) {
        console.warn(`Failed to fetch tracklist for MBID ${createRecordDto.mbid}:`, error.message);
      }
    }

    const recordData = { ...createRecordDto, tracklist };
    const record = await this.recordRepository.create(recordData);

    // Invalidate caches
    await this.cacheAdapter.invalidatePattern('records:*');
    await this.cacheAdapter.set(this.cacheAdapter.generateKey('record', { id: record._id.toString() }), record, 600);

    return record;
  }

  async findAll({
    q,
    artist,
    album,
    format,
    category,
    page = 1,
    limit = 10,
  }: FindAllRecordsParams): Promise<PaginatedResult<Record>> {
    const maxLimit = Math.min(limit, 100);

    const searchParams = {
      q,
      artist,
      album,
      format,
      category,
      page,
      limit: maxLimit,
    };

    const cacheKey = this.cacheAdapter.generateKey('search', searchParams);

    // Try to get from cache first
    const cached = await this.cacheAdapter.get<PaginatedResult<Record>>(cacheKey);
    if (cached) {
      return cached;
    }

    let result: PaginatedResult<Record>;

    if (q) {
      // Text search
      result = await this.recordRepository.searchByText(q, page, maxLimit);
    } else if (artist || album || format || category) {
      // Filter search
      result = await this.recordRepository.findByFilters({ artist, album, format, category }, page, maxLimit);
    } else {
      // Get all
      result = await this.recordRepository.findAll({}, page, maxLimit);
    }

    // Cache the result
    await this.cacheAdapter.set(cacheKey, result, 300);

    return result;
  }

  async findById(id: string): Promise<Record> {
    const cacheKey = this.cacheAdapter.generateKey('record', { id });

    // Try cache first
    const cached = await this.cacheAdapter.get<Record>(cacheKey);
    if (cached) {
      return cached;
    }

    const record = await this.recordRepository.findById(id);
    if (!record) {
      throw new RecordNotFoundException(id);
    }

    // Cache the record
    await this.cacheAdapter.set(cacheKey, record, 600);

    return record;
  }

  async update(id: string, updateRecordDto: UpdateRecordRequestDTO): Promise<Record> {
    const existingRecord = await this.recordRepository.findById(id);
    if (!existingRecord) {
      throw new RecordNotFoundException(id);
    }

    // Check for duplicates if unique fields are being updated
    if (updateRecordDto.artist || updateRecordDto.album || updateRecordDto.format) {
      const duplicateRecord = await this.recordRepository.findByArtistAlbumFormat(
        updateRecordDto.artist || existingRecord.artist,
        updateRecordDto.album || existingRecord.album,
        updateRecordDto.format || existingRecord.format,
      );

      if (duplicateRecord && duplicateRecord._id.toString() !== id) {
        throw new RecordAlreadyExistsException(
          updateRecordDto.artist || existingRecord.artist,
          updateRecordDto.album || existingRecord.album,
          updateRecordDto.format || existingRecord.format,
        );
      }
    }

    const updateData: Partial<UpdateRecordRequestDTO & { tracklist?: string[] }> = { ...updateRecordDto };

    // Fetch new tracklist if MBID changed
    if (updateRecordDto.mbid && updateRecordDto.mbid !== existingRecord.mbid) {
      try {
        const tracklist = await this.musicBrainzService.getTracklist(updateRecordDto.mbid);
        updateData.tracklist = tracklist;
      } catch (error) {
        console.warn(`Failed to fetch tracklist for MBID ${updateRecordDto.mbid}:`, error.message);
        updateData.tracklist = [];
      }
    }

    const updatedRecord = await this.recordRepository.update(id, updateData);
    if (!updatedRecord) {
      throw new RecordNotFoundException(id);
    }

    // Invalidate caches
    await this.cacheAdapter.invalidatePattern('records:*');
    await this.cacheAdapter.del(this.cacheAdapter.generateKey('record', { id }));

    return updatedRecord;
  }
}
