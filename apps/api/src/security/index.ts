/**
 * Job Express Bénin - Security Module Exports
 * Public API for security features
 */

// Rate Limiting
export {
  RateLimiterConfigService,
  CustomThrottlerGuard,
  RATE_LIMIT_CONFIGS,
  RateLimitConfig,
  RateLimitOptions,
  RATE_LIMIT_KEY,
  RateLimit,
} from './rate-limiter.config';

// CSRF Protection
export {
  CSRFMiddleware,
  CSRFController,
  CSRFConfig
} from './csrf.middleware';

// Audit Logging
export {
  AuditLoggerService,
  AuditLogEntry,
  AuditLogQuery,
  AuditLogOptions,
  AUDIT_LOG_KEY,
  AuditLog,
} from './audit-logger.service';

// Phone Verification
export {
  PhoneVerificationService,
  VerificationLevelGuard,
  PhoneVerificationConfig,
  VerificationResult,
  PhoneVerificationStatus,
  REQUIRED_VERIFICATION_LEVEL,
  RequireVerificationLevel,
} from './phone-verification.service';

// Fraud Detection
export {
  FraudDetectionService,
  FraudCheckResult,
  FraudFlag,
  FraudFlagType,
  UserBehaviorProfile,
  VelocityCheckConfig
} from './fraud-detection.service';

// File Upload Security
export {
  SecureFileUploadService,
  UploadConfig,
  FileUploadResult,
  SignedUrlOptions,
  AllowedFileType,
  createMulterConfig
} from './file-upload.service';

// GDPR/LOPDP Compliance
export {
  GDPRComplianceService,
  ConsentRecord,
  ConsentPurpose,
  DataExportRequest,
  DataCategory,
  DeletionRequest,
  PrivacyPolicyVersion
} from './gdpr-compliance.service';

// Encryption
export {
  EncryptionService,
  EncryptionConfig,
  EncryptedData,
  FieldEncryptionOptions,
  createEncryptionMiddleware,
  encryptModelData,
  decryptModelData,
} from './encryption.service';

// Security Module
export { SecurityModule, securityModuleConfig } from './security.module';

// Re-export common types
export { VerificationLevel, OTPPurpose, UserRole, UserStatus } from '@prisma/client';