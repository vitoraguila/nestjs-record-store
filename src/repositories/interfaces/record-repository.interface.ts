import { BaseRepository } from './base-repository.interface';
import { Record } from '../../api/schemas/record.schema';

export interface RecordRepository extends BaseRepository<Record> {
  findByArtistAlbumFormat(artist: string, album: string, format: string): Promise<Record | null>;
  searchByText(
    searchTerm: string,
    page?: number,
    limit?: number,
  ): Promise<{
    data: Record[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  findByFilters(
    filters: {
      artist?: string;
      album?: string;
      format?: string;
      category?: string;
    },
    page?: number,
    limit?: number,
  ): Promise<{
    data: Record[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
}
