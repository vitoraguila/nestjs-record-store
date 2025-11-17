import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Record } from '../../api/schemas/record.schema';
import { RecordRepository } from '../interfaces/record-repository.interface';

@Injectable()
export class MongoDbRecordRepository implements RecordRepository {
  constructor(@InjectModel('Record') private readonly recordModel: Model<Record>) {}

  async create(data: Partial<Record>): Promise<Record> {
    const record = await this.recordModel.create(data);
    return record.toObject();
  }

  async findById(id: string): Promise<Record | null> {
    const record = await this.recordModel.findById(id).lean();
    return record as Record | null;
  }

  async findAll(
    filters: { [key: string]: any } = {},
    page = 1,
    limit = 10,
  ): Promise<{
    data: Record[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;
    const maxLimit = Math.min(limit, 100);

    const [data, total] = await Promise.all([
      this.recordModel.find(filters).skip(skip).limit(maxLimit).lean(),
      this.recordModel.countDocuments(filters),
    ]);

    return {
      data: data as Record[],
      total,
      page,
      limit: maxLimit,
      totalPages: Math.ceil(total / maxLimit),
    };
  }

  async update(id: string, data: Partial<Record>): Promise<Record | null> {
    const record = await this.recordModel.findByIdAndUpdate(id, data, { new: true }).lean();
    return record as Record | null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.recordModel.findByIdAndDelete(id);
    return !!result;
  }

  async count(filters: { [key: string]: any } = {}): Promise<number> {
    return this.recordModel.countDocuments(filters);
  }

  async findByArtistAlbumFormat(artist: string, album: string, format: string): Promise<Record | null> {
    const record = await this.recordModel.findOne({ artist, album, format }).lean();
    return record as Record | null;
  }

  async searchByText(
    searchTerm: string,
    page = 1,
    limit = 10,
  ): Promise<{
    data: Record[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const filters = { $text: { $search: searchTerm } };
    return this.findAll(filters, page, limit);
  }

  async findByFilters(
    filters: {
      artist?: string;
      album?: string;
      format?: string;
      category?: string;
    },
    page = 1,
    limit = 10,
  ): Promise<{
    data: Record[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const query: any = {};

    if (filters.artist) {
      query.artist = { $regex: filters.artist, $options: 'i' };
    }
    if (filters.album) {
      query.album = { $regex: filters.album, $options: 'i' };
    }
    if (filters.format) {
      query.format = filters.format;
    }
    if (filters.category) {
      query.category = filters.category;
    }

    return this.findAll(query, page, limit);
  }
}
