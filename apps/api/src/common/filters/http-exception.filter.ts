import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { Request, Response } from 'express'
import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let message = 'Internal server error'
    let errors: Record<string, string> | undefined

    if (exception instanceof HttpException) {
      status = exception.getStatus()
      const exceptionResponse = exception.getResponse()

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as Record<string, unknown>
        message = (responseObj.message as string) || exception.message
        errors = responseObj.errors as Record<string, string>
      } else {
        message = exception.message
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      status = HttpStatus.BAD_REQUEST
      message = this.handlePrismaError(exception)
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST
      message = 'Invalid data provided'
    } else if (exception instanceof ZodError) {
      status = HttpStatus.BAD_REQUEST
      message = 'Validation failed'
      errors = this.formatZodErrors(exception)
    } else if (exception instanceof Error) {
      message = exception.message
    }

    // Log error
    this.logger.error(
      `${request.method} ${request.url} - ${status} - ${message}`,
      exception instanceof Error ? exception.stack : undefined
    )

    // Send response
    response.status(status).json({
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      ...(errors && { errors }),
    })
  }

  private handlePrismaError(error: Prisma.PrismaClientKnownRequestError): string {
    switch (error.code) {
      case 'P2002':
        const target = error.meta?.target as string[]
        return `A record with this ${target?.join(', ') || 'field'} already exists`
      case 'P2025':
        return 'Record not found'
      case 'P2003':
        return 'Foreign key constraint failed'
      case 'P2014':
        return 'Relation violation'
      default:
        return 'Database operation failed'
    }
  }

  private formatZodErrors(error: ZodError): Record<string, string> {
    const formatted: Record<string, string> = {}
    error.errors.forEach((err) => {
      const path = err.path.join('.')
      formatted[path] = err.message
    })
    return formatted
  }
}