import { HttpStatus } from '@nestjs/common';
import { BaseException } from './base.exception';

export class DatabaseConnectionException extends BaseException {
  readonly code = 'DATABASE_CONNECTION_ERROR';
  readonly statusCode = HttpStatus.SERVICE_UNAVAILABLE;

  constructor(details?: string, context?: Record<string, any>) {
    super(`Database connection error${details ? `: ${details}` : ''}`, context);
  }
}

export class CacheException extends BaseException {
  readonly code = 'CACHE_ERROR';
  readonly statusCode = HttpStatus.INTERNAL_SERVER_ERROR;

  constructor(operation: string, details?: string, context?: Record<string, any>) {
    super(`Cache ${operation} operation failed${details ? `: ${details}` : ''}`, context);
  }
}

export class ExternalServiceException extends BaseException {
  readonly code = 'EXTERNAL_SERVICE_ERROR';
  readonly statusCode = HttpStatus.BAD_GATEWAY;

  constructor(serviceName: string, details?: string, context?: Record<string, any>) {
    super(`External service error from ${serviceName}${details ? `: ${details}` : ''}`, context);
  }
}

export class ValidationException extends BaseException {
  readonly code = 'VALIDATION_ERROR';
  readonly statusCode = HttpStatus.BAD_REQUEST;

  constructor(field: string, value: any, reason: string, context?: Record<string, any>) {
    super(`Validation failed for field "${field}" with value "${value}": ${reason}`, {
      field,
      value,
      reason,
      ...context,
    });
  }
}

export class RateLimitException extends BaseException {
  readonly code = 'RATE_LIMIT_EXCEEDED';
  readonly statusCode = HttpStatus.TOO_MANY_REQUESTS;

  constructor(service: string, retryAfter?: number, context?: Record<string, any>) {
    super(`Rate limit exceeded for ${service}${retryAfter ? `. Retry after ${retryAfter} seconds` : ''}`, {
      service,
      retryAfter,
      ...context,
    });
  }
}

export class ConfigurationException extends BaseException {
  readonly code = 'CONFIGURATION_ERROR';
  readonly statusCode = HttpStatus.INTERNAL_SERVER_ERROR;

  constructor(configKey: string, details?: string, context?: Record<string, any>) {
    super(`Configuration error for "${configKey}"${details ? `: ${details}` : ''}`, {
      configKey,
      ...context,
    });
  }
}
