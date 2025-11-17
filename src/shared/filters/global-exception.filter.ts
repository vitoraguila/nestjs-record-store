import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { BaseException } from '../exceptions/base.exception';
import { Error as MongooseError } from 'mongoose';

interface ErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  method: string;
  message: string;
  error?: string;
  code?: string;
  context?: Record<string, any>;
  requestId?: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const errorResponse = this.buildErrorResponse(exception, request);

    // Log the error with appropriate level
    this.logError(exception, errorResponse, request);

    // Send response
    response.status(errorResponse.statusCode).json(errorResponse);
  }

  private buildErrorResponse(exception: unknown, request: Request): ErrorResponse {
    const timestamp = new Date().toISOString();
    const path = request.url;
    const method = request.method;
    const requestId = request.headers['x-request-id'] as string;

    // Handle our custom business exceptions
    if (exception instanceof BaseException) {
      return {
        statusCode: exception.statusCode,
        timestamp,
        path,
        method,
        message: exception.message,
        error: exception.name,
        code: exception.code,
        context: exception.context,
        requestId,
      };
    }

    // Handle NestJS HttpExceptions
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();

      return {
        statusCode: status,
        timestamp,
        path,
        method,
        message: typeof response === 'string' ? response : (response as any).message || exception.message,
        error: exception.name,
        requestId,
      };
    }

    // Handle Mongoose CastError (invalid ObjectId format)
    if (exception instanceof MongooseError.CastError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        timestamp,
        path,
        method,
        message: 'Invalid ID format',
        error: 'BadRequest',
        requestId,
      };
    }

    // Handle Mongoose ValidationError
    if (exception instanceof MongooseError.ValidationError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        timestamp,
        path,
        method,
        message: 'Validation failed',
        error: 'ValidationError',
        requestId,
      };
    }

    // Handle unexpected errors
    if (exception instanceof Error) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        timestamp,
        path,
        method,
        message: process.env.NODE_ENV === 'production' ? 'Internal server error' : exception.message,
        error: 'InternalServerError',
        requestId,
      };
    }

    // Handle completely unknown exceptions
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      timestamp,
      path,
      method,
      message: 'Internal server error',
      error: 'UnknownError',
      requestId,
    };
  }

  private logError(exception: unknown, errorResponse: ErrorResponse, request: Request): void {
    const { statusCode, path, method, message, code, context } = errorResponse;
    const userAgent = request.headers['user-agent'] || 'unknown';
    const ip = request.ip || request.connection.remoteAddress;

    const logContext = {
      statusCode,
      path,
      method,
      userAgent,
      ip,
      code,
      context,
      stack: exception instanceof Error ? exception.stack : undefined,
    };

    // Log with appropriate level based on status code
    if (statusCode >= 500) {
      // Server errors - these need immediate attention
      this.logger.error(`Server Error: ${message}`, logContext);
    } else if (statusCode >= 400) {
      // Client errors - less critical but still worth logging
      this.logger.warn(`Client Error: ${message}`, logContext);
    } else {
      // Other status codes
      this.logger.log(`Request Error: ${message}`, logContext);
    }

    // Always log critical business exceptions regardless of status code
    if (exception instanceof BaseException && this.isCriticalException(exception)) {
      this.logger.error(`Critical Business Exception: ${message}`, {
        ...logContext,
        exceptionType: exception.constructor.name,
      });
    }
  }

  private isCriticalException(exception: BaseException): boolean {
    const criticalCodes = ['DATABASE_CONNECTION_ERROR', 'EXTERNAL_SERVICE_ERROR', 'CONFIGURATION_ERROR'];

    return criticalCodes.includes(exception.code);
  }
}
