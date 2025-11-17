import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

export function UpdateRecordDecorators() {
  return applyDecorators(
    ApiOperation({ summary: 'Update an existing record' }),
    ApiResponse({ status: 200, description: 'Record updated successfully' }),
    ApiResponse({ status: 404, description: 'Record not found' }),
    ApiResponse({ status: 409, description: 'Duplicate record conflict' }),
  );
}
