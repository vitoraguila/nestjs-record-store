import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

export function CreateRecordDecorators() {
  return applyDecorators(
    ApiOperation({ summary: 'Create a new record' }),
    ApiResponse({ status: 201, description: 'Record successfully created' }),
    ApiResponse({ status: 400, description: 'Bad Request' }),
    ApiResponse({ status: 409, description: 'Record already exists' }),
  );
}
