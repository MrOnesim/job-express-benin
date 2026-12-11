/**
 * Job Express Bénin - All Exceptions Filter
 * Global exception handling with consistent error responses
 */

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { ERROR_CODES, HTTP_STATUS } from '@job-express/shared';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { statusCode, errorCode, message, details } = this.getErrorDetails(exception);

    // Log error
    this.logger.error(
      `${request.method} ${request.url} - ${statusCode} - ${message}`,
      exception instanceof Error ? exception.stack : '',
    );

    // Send response
    response.status(statusCode).json({
      success: false,
      error: {
        code: errorCode,
        message,
        details,
      },
      meta: {
        timestamp: new Date().toISOString(),
        path: request.url,
        method: request.method,
      },
    });
  }

  private getErrorDetails(exception: unknown): {
    statusCode: number;
    errorCode: string;
    message: string;
    details?: Record<string, unknown>;
  } {
    // HttpException (NestJS built-in)
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const statusCode = exception.getStatus();

      if (typeof response === 'object' && response !== null) {
        const res = response as Record<string, unknown>;
        return {
          statusCode,
          errorCode: (res.errorCode as string) || this.getHttpErrorCode(statusCode),
          message: (res.message as string) || exception.message,
          details: res.details as Record<string, unknown>,
        };
      }

      return {
        statusCode,
        errorCode: this.getHttpErrorCode(statusCode),
        message: exception.message,
      };
    }

    // Zod validation errors
    if (exception instanceof ZodError) {
      return {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        errorCode: ERROR_CODES.VALIDATION_ERROR,
        message: 'Validation failed',
        details: {
          errors: exception.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
            code: e.code,
          })),
        },
      };
    }

    // Prisma errors
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.handlePrismaError(exception);
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        errorCode: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid database operation',
      };
    }

    // Generic Error
    if (exception instanceof Error) {
      return {
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        errorCode: ERROR_CODES.INTERNAL_ERROR,
        message: process.env.NODE_ENV === 'production'
          ? 'An unexpected error occurred'
          : exception.message,
      };
    }

    // Unknown error
    return {
      statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      errorCode: ERROR_CODES.INTERNAL_ERROR,
      message: 'An unexpected error occurred',
    };
  }

  private handlePrismaError(exception: Prisma.PrismaClientKnownRequestError): {
    statusCode: number;
    errorCode: string;
    message: string;
  } {
    switch (exception.code) {
      case 'P2002': // Unique constraint violation
        return {
          statusCode: HTTP_STATUS.CONFLICT,
          errorCode: ERROR_CODES.PHONE_ALREADY_REGISTERED,
          message: 'A record with this value already exists',
        };
      case 'P2025': // Record not found
        return {
          statusCode: HTTP_STATUS.NOT_FOUND,
          errorCode: ERROR_CODES.NOT_FOUND,
          message: 'Resource not found',
        };
      case 'P2003': // Foreign key constraint
        return {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          errorCode: ERROR_CODES.INVALID_INPUT,
          message: 'Referenced resource does not exist',
        };
      default:
        return {
          statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
          errorCode: ERROR_CODES.DATABASE_ERROR,
          message: 'Database operation failed',
        };
    }
  }

  private getHttpErrorCode(statusCode: number): string {
    switch (statusCode) {
      case HTTP_STATUS.BAD_REQUEST:
        return ERROR_CODES.VALIDATION_ERROR;
      case HTTP_STATUS.UNAUTHORIZED:
        return ERROR_CODES.UNAUTHORIZED;
      case HTTP_STATUS.FORBIDDEN:
        return ERROR_CODES.FORBIDDEN;
      case HTTP_STATUS.NOT_FOUND:
        return ERROR_CODES.NOT_FOUND;
      case HTTP_STATUS.CONFLICT:
        return ERROR_CODES.INVALID_STATE_TRANSITION;
      case HTTP_STATUS.UNPROCESSABLE_ENTITY:
        return ERROR_CODES.VALIDATION_ERROR;
      case HTTP_STATUS.TOO_MANY_REQUESTS:
        return ERROR_CODES.RATE_LIMIT_EXCEEDED;
      default:
        return ERROR_CODES.INTERNAL_ERROR;
    }
  }
}