import { HttpStatus } from '@nestjs/common';
import { BaseException } from './base.exception';

export class RecordNotFoundException extends BaseException {
  readonly code = 'RECORD_NOT_FOUND';
  readonly statusCode = HttpStatus.NOT_FOUND;

  constructor(identifier: string, context?: Record<string, any>) {
    super(`Record not found: ${identifier}`, { identifier, ...context });
  }
}

export class RecordAlreadyExistsException extends BaseException {
  readonly code = 'RECORD_ALREADY_EXISTS';
  readonly statusCode = HttpStatus.CONFLICT;

  constructor(artist: string, album: string, format: string, context?: Record<string, any>) {
    super(`Record already exists: "${artist}" - "${album}" (${format})`, { artist, album, format, ...context });
  }
}

export class OrderNotFoundException extends BaseException {
  readonly code = 'ORDER_NOT_FOUND';
  readonly statusCode = HttpStatus.NOT_FOUND;

  constructor(orderId: string, context?: Record<string, any>) {
    super(`Order not found: ${orderId}`, { orderId, ...context });
  }
}

export class InsufficientStockException extends BaseException {
  readonly code = 'INSUFFICIENT_STOCK';
  readonly statusCode = HttpStatus.BAD_REQUEST;

  constructor(recordTitle: string, requested: number, available: number, context?: Record<string, any>) {
    super(`Insufficient stock for "${recordTitle}". Requested: ${requested}, Available: ${available}`, {
      recordTitle,
      requested,
      available,
      ...context,
    });
  }
}

export class InvalidOrderStatusException extends BaseException {
  readonly code = 'INVALID_ORDER_STATUS';
  readonly statusCode = HttpStatus.BAD_REQUEST;

  constructor(status: string, validStatuses: string[], context?: Record<string, any>) {
    super(`Invalid order status: "${status}". Valid statuses: ${validStatuses.join(', ')}`, {
      status,
      validStatuses,
      ...context,
    });
  }
}

export class InvalidMbidException extends BaseException {
  readonly code = 'INVALID_MBID';
  readonly statusCode = HttpStatus.BAD_REQUEST;

  constructor(mbid: string, context?: Record<string, any>) {
    super(`Invalid MusicBrainz ID format: ${mbid}`, { mbid, ...context });
  }
}
