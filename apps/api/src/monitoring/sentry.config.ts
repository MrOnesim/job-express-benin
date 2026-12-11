/**
 * Job Express Bénin - Sentry Configuration
 * Error tracking and performance monitoring
 */

import * as Sentry from '@sentry/node'
import { nodeProfilingIntegration } from '@sentry/profiling-node'
import { ConfigService } from '@nestjs/config'

export function initSentry(configService: ConfigService): void {
  const dsn = configService.get<string>('SENTRY_DSN')
  const environment = configService.get<string>('NODE_ENV') || 'development'
  const release = configService.get<string>('APP_VERSION') || '1.0.0'

  if (!dsn) {
    console.warn('SENTRY_DSN not configured, skipping Sentry initialization')
    return
  }

  Sentry.init({
    dsn,
    environment,
    release,

    // Performance monitoring
    tracesSampleRate: environment === 'production' ? 0.1 : 1.0,
    profilesSampleRate: environment === 'production' ? 0.1 : 1.0,

    // Integrations
    integrations: [
      nodeProfilingIntegration(),
      // HTTP integration for automatic request tracking
      Sentry.httpIntegration(),
      // Express integration for automatic middleware
      Sentry.expressIntegration(),
      // Prisma integration for database queries
      Sentry.prismaIntegration(),
    ],

    // Error filtering
    beforeSend(event, hint) {
      // Don't send errors in development
      if (environment === 'development') {
        return null
      }

      // Filter out known noise
      const error = hint.originalException
      if (error instanceof Error) {
        // Ignore network errors that are likely client-side
        if (error.message.includes('ECONNRESET') ||
            error.message.includes('socket hang up')) {
          return null
        }

        // Ignore validation errors (400s)
        if (error.name === 'ValidationError' ||
            error.name === 'BadRequestException') {
          return null
        }
      }

      return event
    },

    // Context enrichment
    initialScope: {
      tags: {
        service: 'job-express-api',
        region: 'benin',
      },
    },

    // Debug mode in development
    debug: environment === 'development',
  })

  console.log(`Sentry initialized for ${environment} environment`)
}

export { Sentry }