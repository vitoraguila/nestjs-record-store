import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { RecordCategory, RecordFormat } from '../schemas/record.enum';

export function FindAllRecordsDecorators() {
  return applyDecorators(
    ApiOperation({
      summary: 'Get records with optional filters and pagination',
    }),
    ApiResponse({
      status: 200,
      description: 'Paginated list of records',
      schema: {
        type: 'object',
        properties: {
          data: {
            type: 'array',
            items: { $ref: '#/components/schemas/Record' },
          },
          total: { type: 'number' },
          page: { type: 'number' },
          limit: { type: 'number' },
          totalPages: { type: 'number' },
        },
      },
    }),
    ApiQuery({
      name: 'q',
      required: false,
      description: 'Text search across artist, album, and category fields',
      type: String,
    }),
    ApiQuery({
      name: 'artist',
      required: false,
      description: 'Filter by artist name (partial match)',
      type: String,
    }),
    ApiQuery({
      name: 'album',
      required: false,
      description: 'Filter by album name (partial match)',
      type: String,
    }),
    ApiQuery({
      name: 'format',
      required: false,
      description: 'Filter by record format',
      enum: RecordFormat,
      type: String,
    }),
    ApiQuery({
      name: 'category',
      required: false,
      description: 'Filter by record category',
      enum: RecordCategory,
      type: String,
    }),
    ApiQuery({
      name: 'page',
      required: false,
      description: 'Page number (default: 1)',
      type: Number,
    }),
    ApiQuery({
      name: 'limit',
      required: false,
      description: 'Records per page (default: 20, max: 100)',
      type: Number,
    }),
  );
}
