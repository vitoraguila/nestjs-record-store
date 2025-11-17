import { Controller, Get, Post, Body, Param, Query, Put, ParseIntPipe } from '@nestjs/common';
import { Record } from '../schemas/record.schema';
import { CreateRecordRequestDTO } from '../dtos/create-record.request.dto';
import { RecordCategory, RecordFormat } from '../schemas/record.enum';
import { UpdateRecordRequestDTO } from '../dtos/update-record.request.dto';
import { RecordServiceV2 } from '../../domain/services/record.service';
import { CreateRecordDecorators, UpdateRecordDecorators, FindAllRecordsDecorators } from '../decorators';

@Controller('records')
export class RecordController {
  constructor(private readonly recordService: RecordServiceV2) {}

  @Post()
  @CreateRecordDecorators()
  async create(@Body() createRecordDto: CreateRecordRequestDTO): Promise<Record> {
    return this.recordService.create(createRecordDto);
  }

  @Put(':id')
  @UpdateRecordDecorators()
  async update(@Param('id') id: string, @Body() updateRecordDto: UpdateRecordRequestDTO): Promise<Record> {
    return this.recordService.update(id, updateRecordDto);
  }

  @Get()
  @FindAllRecordsDecorators()
  async findAll(
    @Query('q') q?: string,
    @Query('artist') artist?: string,
    @Query('album') album?: string,
    @Query('format') format?: RecordFormat,
    @Query('category') category?: RecordCategory,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 20,
  ) {
    return this.recordService.findAll({
      q,
      artist,
      album,
      format,
      category,
      page,
      limit,
    });
  }
}
