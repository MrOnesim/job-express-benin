/**
 * Job Express Bénin - Security Module
 * Central security module exporting all security services
 */

import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';

// Services
import { RateLimiterConfigService, CustomThrottlerGuard } from './rate-limiter.config';
import { CSRFMiddleware } from './csrf.middleware';
import { AuditLoggerService } from './audit-logger.service';
import { PhoneVerificationService, VerificationLevelGuard } from './phone-verification.service';
import { FraudDetectionService } from './fraud-detection.service';
import { SecureFileUploadService } from './file-upload.service';
import { GDPRComplianceService } from './gdpr-compliance.service';
import { EncryptionService } from './encryption.service';

// Guards
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

// Controllers
import { CSRFController } from './csrf.middleware';

@Global()
@Module({
  imports: [
    ConfigModule,
    PrismaModule,
  ],
  providers: [
    // Rate limiting
    RateLimiterConfigService,
    CustomThrottlerGuard,

    // CSRF protection
    CSRFMiddleware,

    // Audit logging
    AuditLoggerService,

    // Phone verification
    PhoneVerificationService,
    VerificationLevelGuard,

    // Fraud detection
    FraudDetectionService,

    // File upload security
    SecureFileUploadService,

    // GDPR/LOPDP compliance
    GDPRComplianceService,

    // Encryption
    EncryptionService,

    // Existing guards
    JwtAuthGuard,
    RolesGuard,
  ],
  controllers: [
    CSRFController,
  ],
  exports: [
    // Export all security services
    RateLimiterConfigService,
    CustomThrottlerGuard,
    CSRFMiddleware,
    AuditLoggerService,
    PhoneVerificationService,
    VerificationLevelGuard,
    FraudDetectionService,
    SecureFileUploadService,
    GDPRComplianceService,
    EncryptionService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class SecurityModule {}

/**
 * Security module configuration for app.module.ts
 */
export const securityModuleConfig = {
  // Rate limiting
  throttle: {
    default: { ttl: 60000, limit: 100 },
    auth: { ttl: 900000, limit: 10 },
    payment: { ttl: 3600000, limit: 10 },
    upload: { ttl: 3600000, limit: 20 },
  },

  // CSRF
  csrf: {
    cookieName: 'csrf_token',
    headerName: 'x-csrf-token',
    ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
    ignoredPaths: [
      '/api/auth/*',
      '/api/webhooks/*',
      '/api/health',
      '/api/docs*',
    ],
  },

  // Helmet/CSP
  helmet: {
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
    csp: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'wss:', 'https://api.flutterwave.com', 'https://api.stripe.com'],
    },
  },

  // Encryption
  encryption: {
    algorithm: 'aes-256-gcm',
    piiFields: [
      'email', 'phone', 'firstName', 'lastName', 'address', 'city',
      'dateOfBirth', 'nationalId', 'passportNumber', 'bankAccount',
      'taxId', 'avatar', 'cvUrl', 'linkedinUrl', 'portfolioUrl',
    ],
  },

  // File upload
  fileUpload: {
    maxFileSize: 100 * 1024 * 1024, // 100MB
    maxFilesPerRequest: 10,
    allowedTypes: [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'video/mp4', 'video/quicktime',
      'audio/mpeg', 'audio/wav',
    ],
    enableVirusScan: true,
    enableContentValidation: true,
  },

  // GDPR/LOPDP
  gdpr: {
    retentionPeriods: {
      profile: 365 * 7,
      jobs: 365 * 3,
      applications: 365 * 3,
      messages: 365 * 2,
      transactions: 365 * 10,
      ratings: 365 * 3,
      notifications: 365,
      consents: 365 * 7,
      audit_logs: 365 * 7,
    },
    exportFormats: ['json', 'csv', 'pdf'],
    deletionConfirmationHours: 24,
    exportExpiryDays: 7,
  },

  // Fraud detection
  fraud: {
    velocityChecks: {
      login: { windowMs: 15 * 60 * 1000, maxActions: 5 },
      register: { windowMs: 60 * 60 * 1000, maxActions: 3 },
      password_reset: { windowMs: 60 * 60 * 1000, maxActions: 3 },
      otp_request: { windowMs: 5 * 60 * 1000, maxActions: 3 },
      job_post: { windowMs: 60 * 60 * 1000, maxActions: 10 },
      application: { windowMs: 60 * 60 * 1000, maxActions: 20 },
      message: { windowMs: 60 * 1000, maxActions: 30 },
      payment: { windowMs: 60 * 60 * 1000, maxActions: 5 },
    },
    riskThresholds: {
      review: 25,
      challenge: 50,
      block: 80,
    },
  },

  // Phone verification
  phoneVerification: {
    otpLength: 6,
    otpExpiryMinutes: 10,
    maxAttempts: 3,
    resendCooldownMinutes: 2,
    dailyLimit: 10,
    hourlyLimit: 3,
  },
};