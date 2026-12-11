import { NestFactory } from '@nestjs/core'
import { ValidationPipe, VersioningType } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { AppModule } from './app.module'
import { HttpExceptionFilter } from './common/filters/http-exception.filter'
import { TransformInterceptor } from './common/interceptors/transform.interceptor'
import { LoggingInterceptor } from './common/interceptors/logging.interceptor'
import { createSecurityConfig, applySecurityMiddleware } from './security/helmet.config'
import { CSRFMiddleware } from './security/csrf.middleware'
import { CustomThrottlerGuard } from './security/rate-limiter.config'
import { ConfigService } from '@nestjs/config'
import { MetricsService } from './monitoring/metrics.service'
import { initSentry } from './monitoring/sentry.config'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const configService = app.get(ConfigService)

  // Global prefix
  app.setGlobalPrefix('api')

  // Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  })

  // Cookie parser for CSRF
  app.use(cookieParser(configService.get('COOKIE_SECRET') || 'cookie-secret-change-in-production'))

  // Initialize Sentry for error tracking
  initSentry(configService)

  // Metrics middleware for Prometheus
  const metricsService = app.get(MetricsService)
  app.use((req, res, next) => {
    const start = Date.now()
    const originalSend = res.send

    res.send = function (body?: any): Response {
      const duration = Date.now() - start
      const reqSize = req.headers['content-length'] ? parseInt(req.headers['content-length']) : 0
      const resSize = Buffer.byteLength(body || '')

      metricsService.incrementHttpRequest(
        req.method,
        req.route?.path || req.path,
        res.statusCode,
        duration,
        reqSize,
        resSize
      )

      return originalSend.call(this, body)
    }

    next()
  })

  // CORS - Enhanced configuration
  const corsOrigins = configService.get('CORS_ORIGIN')?.split(',') || [
    'http://localhost:3000',
    'http://localhost:3001',
    'https://jobexpress.bj',
    'https://admin.jobexpress.bj',
  ]

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true)

      if (corsOrigins.includes(origin)) {
        return callback(null, true)
      }

      // Allow subdomains of jobexpress.bj in production
      if (configService.get('NODE_ENV') === 'production' && origin.endsWith('.jobexpress.bj')) {
        return callback(null, true)
      }

      callback(new Error('Not allowed by CORS'))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-CSRF-Token',
      'Accept',
      'Origin',
    ],
    exposedHeaders: ['X-CSRF-Token'],
    maxAge: 86400, // 24 hours
  })

  // Apply enhanced security middleware (Helmet, HSTS, CSP, etc.)
  await applySecurityMiddleware(app)

  // CSRF Protection Middleware
  const csrfMiddleware = app.get(CSRFMiddleware)
  app.use((req, res, next) => csrfMiddleware.use(req, res, next))

  // Custom Throttler Guard for per-endpoint rate limiting
  const customThrottlerGuard = app.get(CustomThrottlerGuard)
  app.useGlobalGuards(customThrottlerGuard)

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      disableErrorMessages: configService.get('NODE_ENV') === 'production',
      validationError: {
        target: false,
        value: false,
      },
    })
  )

  // Global filters
  app.useGlobalFilters(new HttpExceptionFilter())

  // Global interceptors
  app.useGlobalInterceptors(new LoggingInterceptor())
  app.useGlobalInterceptors(new TransformInterceptor())

  // Swagger documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Job Express Bénin API')
    .setDescription('API documentation for Job Express Bénin job marketplace platform')
    .setVersion('1.0')
    .addBearerAuth()
    .addCookieAuth('csrf_token')
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management')
    .addTag('jobs', 'Job management')
    .addTag('applications', 'Job applications')
    .addTag('conversations', 'Messaging')
    .addTag('transactions', 'Payments')
    .addTag('ratings', 'Ratings & reviews')
    .addTag('notifications', 'Notifications')
    .addTag('categories', 'Job categories')
    .addTag('skills', 'Skills')
    .addTag('admin', 'Admin panel')
    .addTag('security', 'Security endpoints')
    .addTag('gdpr', 'GDPR/LOPDP compliance')
    .build()

  const document = SwaggerModule.createDocument(app, swaggerConfig)
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  })

  const port = configService.get('PORT') || 4000
  await app.listen(port)

  const protocol = configService.get('NODE_ENV') === 'production' ? 'https' : 'http'
  const host = configService.get('API_HOST') || 'localhost'

  console.log(`🚀 API running on ${protocol}://${host}:${port}`)
  console.log(`📚 Swagger docs: ${protocol}://${host}:${port}/api/docs`)
  console.log(`🔒 Security features enabled: Helmet, CSP, HSTS, CSRF, Rate Limiting, Audit Logging`)
}

bootstrap()