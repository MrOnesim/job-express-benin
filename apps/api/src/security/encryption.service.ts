/**
 * Job Express Bénin - Data Encryption Service
 * Encryption at rest for PII fields, key management
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

export interface EncryptionConfig {
  algorithm: string;
  keyLength: number;
  ivLength: number;
  tagLength: number;
  saltLength: number;
  iterations: number;
}

export interface EncryptedData {
  encrypted: string; // base64
  iv: string; // base64
  tag: string; // base64
  salt: string; // base64
  algorithm: string;
  version: number;
}

export interface FieldEncryptionOptions {
  fields: string[];
  context?: string; // Additional authenticated data
}

@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);
  private readonly config: EncryptionConfig;
  private readonly masterKey: Buffer;

  // Fields that should be encrypted (PII)
  private readonly piiFields = new Set([
    'email',
    'phone',
    'firstName',
    'lastName',
    'address',
    'city',
    'dateOfBirth',
    'nationalId',
    'passportNumber',
    'bankAccount',
    'taxId',
    'avatar',
    'cvUrl',
    'linkedinUrl',
    'portfolioUrl',
  ]);

  constructor(private configService: ConfigService) {
    this.config = {
      algorithm: 'aes-256-gcm',
      keyLength: 32, // 256 bits
      ivLength: 12, // 96 bits for GCM
      tagLength: 16, // 128 bits
      saltLength: 32,
      iterations: 100000,
    };

    // Derive master key from config
    const masterKeyBase = configService.get('ENCRYPTION_MASTER_KEY') || 'default-master-key-change-in-production';
    this.masterKey = crypto.scryptSync(masterKeyBase, 'job-express-salt', this.config.keyLength);
  }

  /**
   * Encrypt a single field value
   */
  encrypt(plaintext: string, context?: string): EncryptedData {
    if (!plaintext) return plaintext as any;

    try {
      // Generate random salt and IV
      const salt = crypto.randomBytes(this.config.saltLength);
      const iv = crypto.randomBytes(this.config.ivLength);

      // Derive encryption key from master key and salt
      const key = crypto.scryptSync(this.masterKey, salt, this.config.keyLength);

      // Create cipher
      const cipher = crypto.createCipheriv(this.config.algorithm, key, iv, {
        authTagLength: this.config.tagLength,
      });

      // Add context as additional authenticated data
      if (context) {
        cipher.setAAD(Buffer.from(context));
      }

      // Encrypt
      let encrypted = cipher.update(plaintext, 'utf8', 'base64');
      encrypted += cipher.final('base64');

      // Get auth tag
      const tag = cipher.getAuthTag();

      return {
        encrypted,
        iv: iv.toString('base64'),
        tag: tag.toString('base64'),
        salt: salt.toString('base64'),
        algorithm: this.config.algorithm,
        version: 1,
      };
    } catch (error) {
      this.logger.error('Encryption failed', error);
      throw new Error('Encryption failed');
    }
  }

  /**
   * Decrypt a field value
   */
  decrypt(encryptedData: EncryptedData, context?: string): string {
    if (!encryptedData || typeof encryptedData === 'string') {
      return encryptedData as string; // Not encrypted
    }

    try {
      const { encrypted, iv, tag, salt, algorithm } = encryptedData;

      // Derive key
      const key = crypto.scryptSync(this.masterKey, Buffer.from(salt, 'base64'), this.config.keyLength);

      // Create decipher
      const decipher = crypto.createDecipheriv(algorithm, key, Buffer.from(iv, 'base64'), {
        authTagLength: this.config.tagLength,
      });

      // Set auth tag
      decipher.setAuthTag(Buffer.from(tag, 'base64'));

      // Add context as additional authenticated data
      if (context) {
        decipher.setAAD(Buffer.from(context));
      }

      // Decrypt
      let decrypted = decipher.update(encrypted, 'base64', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      this.logger.error('Decryption failed', error);
      throw new Error('Decryption failed - data may be corrupted or tampered');
    }
  }

  /**
   * Encrypt multiple fields in an object
   */
  encryptFields<T extends Record<string, any>>(data: T, options: FieldEncryptionOptions): T {
    const result = { ...data };
    const context = options.context || 'default';

    for (const field of options.fields) {
      if (result[field] && typeof result[field] === 'string') {
        result[field] = this.encrypt(result[field], `${context}:${field}`);
      }
    }

    return result;
  }

  /**
   * Decrypt multiple fields in an object
   */
  decryptFields<T extends Record<string, any>>(data: T, options: FieldEncryptionOptions): T {
    const result = { ...data };
    const context = options.context || 'default';

    for (const field of options.fields) {
      if (result[field] && typeof result[field] === 'object' && result[field].encrypted) {
        result[field] = this.decrypt(result[field] as EncryptedData, `${context}:${field}`);
      }
    }

    return result;
  }

  /**
   * Check if a field should be encrypted
   */
  isPIIField(fieldName: string): boolean {
    return this.piiFields.has(fieldName);
  }

  /**
   * Get all PII field names
   */
  getPIIFields(): string[] {
    return Array.from(this.piiFields);
  }

  /**
   * Hash sensitive data for indexing/searching (deterministic)
   */
  hashForIndex(plaintext: string, context?: string): string {
    const salt = 'job-express-index-salt'; // Fixed salt for deterministic hashing
    const key = crypto.scryptSync(this.masterKey, salt, this.config.keyLength);
    const hmac = crypto.createHmac('sha256', key);
    hmac.update(`${context || 'index'}:${plaintext}`);
    return hmac.digest('hex');
  }

  /**
   * Generate secure random token
   */
  generateToken(length = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Generate API key with prefix
   */
  generateApiKey(prefix = 'jeb'): string {
    const token = this.generateToken(24);
    return `${prefix}_${token}`;
  }

  /**
   * Hash password (using bcrypt via separate service)
   * This is for reference - actual password hashing uses bcrypt
   */
  hashPassword(password: string): string {
    // Use bcrypt in auth service instead
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
  }

  /**
   * Verify password hash
   */
  verifyPassword(password: string, hash: string): boolean {
    const [salt, storedHash] = hash.split(':');
    const computedHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(storedHash), Buffer.from(computedHash));
  }

  /**
   * Rotate encryption keys
   * This would re-encrypt all data with a new master key
   */
  async rotateKeys(newMasterKey: string): Promise<{ rotated: number; failed: number }> {
    this.logger.warn('Key rotation initiated - this is a sensitive operation');

    const newKey = crypto.scryptSync(newMasterKey, 'job-express-salt', this.config.keyLength);
    let rotated = 0;
    let failed = 0;

    // In production, this would:
    // 1. Scan all encrypted fields in database
    // 2. Decrypt with old key
    // 3. Re-encrypt with new key
    // 4. Update in batches

    this.logger.log(`Key rotation completed: ${rotated} rotated, ${failed} failed`);

    return { rotated, failed };
  }

  /**
   * Create encrypted backup of encryption keys
   */
  exportKeyBackup(passphrase: string): string {
    const backup = {
      masterKey: this.masterKey.toString('base64'),
      config: this.config,
      createdAt: new Date().toISOString(),
      version: 1,
    };

    const key = crypto.scryptSync(passphrase, 'backup-salt', this.config.keyLength);
    const iv = crypto.randomBytes(this.config.ivLength);
    const cipher = crypto.createCipheriv(this.config.algorithm, key, iv);

    let encrypted = cipher.update(JSON.stringify(backup), 'utf8', 'base64');
    encrypted += cipher.final('base64');
    const tag = cipher.getAuthTag();

    return JSON.stringify({
      encrypted,
      iv: iv.toString('base64'),
      tag: tag.toString('base64'),
      algorithm: this.config.algorithm,
    });
  }

  /**
   * Restore encryption keys from backup
   */
  importKeyBackup(backupData: string, passphrase: string): void {
    const { encrypted, iv, tag, algorithm } = JSON.parse(backupData);

    const key = crypto.scryptSync(passphrase, 'backup-salt', this.config.keyLength);
    const decipher = crypto.createDecipheriv(algorithm, key, Buffer.from(iv, 'base64'));
    decipher.setAuthTag(Buffer.from(tag, 'base64'));

    let decrypted = decipher.update(encrypted, 'base64', 'utf8');
    decrypted += decipher.final('utf8');

    const backup = JSON.parse(decrypted);

    // Verify backup version compatibility
    if (backup.version !== 1) {
      throw new Error('Incompatible backup version');
    }

    // In production, you would update the master key
    // This is a reference implementation
    this.logger.warn('Key backup restored - master key should be updated in config');
  }
}

/**
 * Prisma middleware for automatic field encryption/decryption
 */
export function createEncryptionMiddleware(encryptionService: EncryptionService) {
  return async (params: Prisma.MiddlewareParams, next: (params: Prisma.MiddlewareParams) => Promise<any>) => {
    const { model, action, args } = params;

    // Models with PII fields
    const modelsWithPII = ['User', 'CandidateProfile', 'EmployerProfile', 'WorkerProfile', 'ClientProfile'];

    if (!modelsWithPII.includes(model)) {
      return next(params);
    }

    // Encrypt PII fields on create/update
    if (action === 'create' || action === 'update' || action === 'upsert') {
      if (args.data) {
        args.data = encryptModelData(args.data, encryptionService, model);
      }
    }

    const result = await next(params);

    // Decrypt PII fields on read
    if (['findUnique', 'findFirst', 'findMany', 'findFirstOrThrow'].includes(action)) {
      if (result) {
        if (Array.isArray(result)) {
          result.forEach(item => decryptModelData(item, encryptionService, model));
        } else {
          decryptModelData(result, encryptionService, model);
        }
      }
    }

    return result;
  };
}

function encryptModelData(data: any, encryptionService: EncryptionService, model: string): any {
  if (!data) return data;

  const piiFields = encryptionService.getPIIFields();
  const context = model;

  for (const field of piiFields) {
    if (data[field] && typeof data[field] === 'string') {
      data[field] = encryptionService.encrypt(data[field], `${context}:${field}`);
    }
  }

  // Handle nested objects
  for (const key of Object.keys(data)) {
    if (data[key] && typeof data[key] === 'object' && !Array.isArray(data[key])) {
      data[key] = encryptModelData(data[key], encryptionService, model);
    }
  }

  return data;
}

function decryptModelData(data: any, encryptionService: EncryptionService, model: string): any {
  if (!data) return data;

  const piiFields = encryptionService.getPIIFields();
  const context = model;

  for (const field of piiFields) {
    if (data[field] && typeof data[field] === 'object' && data[field].encrypted) {
      data[field] = encryptionService.decrypt(data[field], `${context}:${field}`);
    }
  }

  // Handle nested objects
  for (const key of Object.keys(data)) {
    if (data[key] && typeof data[key] === 'object' && !Array.isArray(data[key])) {
      decryptModelData(data[key], encryptionService, model);
    }
  }

  return data;
}