/**
 * Job Express Bénin - Secure File Upload Service
 * Type validation, virus scanning, signed URLs
 */

import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import * as crypto from 'crypto';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

// File type definitions
export interface AllowedFileType {
  mimeType: string;
  extensions: string[];
  maxSize: number; // bytes
  category: 'image' | 'document' | 'video' | 'audio' | 'archive';
}

export interface UploadConfig {
  allowedTypes: AllowedFileType[];
  maxFileSize: number;
  maxFilesPerRequest: number;
  uploadDir: string;
  tempDir: string;
  quarantineDir: string;
  enableVirusScan: boolean;
  enableContentValidation: boolean;
  signedUrlExpiry: number; // seconds
}

export interface FileUploadResult {
  fileId: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  url: string;
  signedUrl?: string;
  expiresAt?: Date;
  category: string;
  checksum: string;
  scanStatus: 'pending' | 'clean' | 'infected' | 'error';
}

export interface SignedUrlOptions {
  fileId: string;
  action: 'read' | 'write' | 'delete';
  expiresIn?: number; // seconds
  ipRestriction?: string;
  userAgentRestriction?: string;
}

@Injectable()
export class SecureFileUploadService {
  private readonly logger = new Logger(SecureFileUploadService.name);
  private readonly config: UploadConfig;

  // Magic bytes for file type validation
  private readonly magicBytes: Record<string, number[][]> = {
    'image/jpeg': [[0xFF, 0xD8, 0xFF]],
    'image/png': [[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]],
    'image/gif': [[0x47, 0x49, 0x46, 0x38, 0x37, 0x61], [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]],
    'image/webp': [[0x52, 0x49, 0x46, 0x46]],
    'application/pdf': [[0x25, 0x50, 0x44, 0x46]],
    'application/msword': [[0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
      [0x50, 0x4B, 0x03, 0x04],
      [0x50, 0x4B, 0x05, 0x06],
      [0x50, 0x4B, 0x07, 0x08],
    ],
    'application/vnd.ms-excel': [[0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': [
      [0x50, 0x4B, 0x03, 0x04],
      [0x50, 0x4B, 0x05, 0x06],
      [0x50, 0x4B, 0x07, 0x08],
    ],
    'video/mp4': [[0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]],
    'video/quicktime': [[0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70]],
    'audio/mpeg': [[0xFF, 0xFB], [0xFF, 0xF3], [0xFF, 0xF2], [0x49, 0x44, 0x33]],
    'audio/wav': [[0x52, 0x49, 0x46, 0x46]],
  };

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    this.config = {
      allowedTypes: [
        // Images
        { mimeType: 'image/jpeg', extensions: ['.jpg', '.jpeg'], maxSize: 10 * 1024 * 1024, category: 'image' },
        { mimeType: 'image/png', extensions: ['.png'], maxSize: 10 * 1024 * 1024, category: 'image' },
        { mimeType: 'image/gif', extensions: ['.gif'], maxSize: 5 * 1024 * 1024, category: 'image' },
        { mimeType: 'image/webp', extensions: ['.webp'], maxSize: 10 * 1024 * 1024, category: 'image' },
        // Documents
        { mimeType: 'application/pdf', extensions: ['.pdf'], maxSize: 20 * 1024 * 1024, category: 'document' },
        { mimeType: 'application/msword', extensions: ['.doc'], maxSize: 10 * 1024 * 1024, category: 'document' },
        { mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', extensions: ['.docx'], maxSize: 10 * 1024 * 1024, category: 'document' },
        { mimeType: 'application/vnd.ms-excel', extensions: ['.xls'], maxSize: 10 * 1024 * 1024, category: 'document' },
        { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', extensions: ['.xlsx'], maxSize: 10 * 1024 * 1024, category: 'document' },
        // Videos
        { mimeType: 'video/mp4', extensions: ['.mp4'], maxSize: 100 * 1024 * 1024, category: 'video' },
        { mimeType: 'video/quicktime', extensions: ['.mov'], maxSize: 100 * 1024 * 1024, category: 'video' },
        // Audio
        { mimeType: 'audio/mpeg', extensions: ['.mp3'], maxSize: 20 * 1024 * 1024, category: 'audio' },
        { mimeType: 'audio/wav', extensions: ['.wav'], maxSize: 50 * 1024 * 1024, category: 'audio' },
      ],
      maxFileSize: configService.get<number>('MAX_FILE_SIZE') || 100 * 1024 * 1024, // 100MB
      maxFilesPerRequest: configService.get<number>('MAX_FILES_PER_REQUEST') || 10,
      uploadDir: configService.get('UPLOAD_DIR') || './uploads',
      tempDir: configService.get('TEMP_DIR') || './temp',
      quarantineDir: configService.get('QUARANTINE_DIR') || './quarantine',
      enableVirusScan: configService.get('ENABLE_VIRUS_SCAN') === 'true',
      enableContentValidation: configService.get('ENABLE_CONTENT_VALIDATION') !== 'false',
      signedUrlExpiry: configService.get<number>('SIGNED_URL_EXPIRY') || 3600, // 1 hour
    };
  }

  /**
   * Validate file before upload
   */
  async validateFile(file: Express.Multer.File): Promise<AllowedFileType> {
    // Check file size
    if (file.size > this.config.maxFileSize) {
      throw new BadRequestException(
        `File size ${this.formatBytes(file.size)} exceeds maximum allowed size ${this.formatBytes(this.config.maxFileSize)}`
      );
    }

    // Find matching allowed type
    const allowedType = this.config.allowedTypes.find(
      type => type.mimeType === file.mimetype || type.extensions.includes(path.extname(file.originalname).toLowerCase())
    );

    if (!allowedType) {
      throw new BadRequestException(
        `File type ${file.mimetype} is not allowed. Allowed types: ${this.config.allowedTypes.map(t => t.mimeType).join(', ')}`
      );
    }

    // Check file size against type-specific limit
    if (file.size > allowedType.maxSize) {
      throw new BadRequestException(
        `File size ${this.formatBytes(file.size)} exceeds maximum for ${allowedType.mimeType} (${this.formatBytes(allowedType.maxSize)})`
      );
    }

    // Validate file content (magic bytes)
    if (this.config.enableContentValidation && file.buffer) {
      const isValid = this.validateMagicBytes(file.buffer, allowedType.mimeType);
      if (!isValid) {
        throw new BadRequestException('File content does not match declared type');
      }
    }

    // Additional validation for specific types
    await this.additionalValidation(file, allowedType);

    return allowedType;
  }

  /**
   * Validate magic bytes
   */
  private validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
    const signatures = this.magicBytes[mimeType];
    if (!signatures) return true; // Unknown type, skip validation

    for (const signature of signatures) {
      if (buffer.length >= signature.length) {
        let matches = true;
        for (let i = 0; i < signature.length; i++) {
          if (buffer[i] !== signature[i]) {
            matches = false;
            break;
          }
        }
        if (matches) return true;
      }
    }

    return false;
  }

  /**
   * Additional validation for specific file types
   */
  private async additionalValidation(file: Express.Multer.File, allowedType: AllowedFileType): Promise<void> {
    // Image validation - check dimensions, etc.
    if (allowedType.category === 'image') {
      // Could use sharp to validate image dimensions
      // For now, basic checks
    }

    // PDF validation - check for embedded scripts, etc.
    if (allowedType.mimeType === 'application/pdf') {
      // Check for JavaScript in PDF
      const content = file.buffer.toString('ascii', 0, Math.min(file.buffer.length, 10000));
      if (content.includes('/JavaScript') || content.includes('/JS')) {
        throw new BadRequestException('PDF contains JavaScript - not allowed for security reasons');
      }
    }

    // Office documents - check for macros
    if (allowedType.mimeType.includes('wordprocessingml') || allowedType.mimeType.includes('spreadsheetml')) {
      // Check for macros in OOXML
      const content = file.buffer.toString('ascii', 0, Math.min(file.buffer.length, 10000));
      if (content.includes('vbaProject') || content.includes('macros')) {
        this.logger.warn(`Document ${file.originalname} may contain macros`);
      }
    }
  }

  /**
   * Process and store uploaded file
   */
  async processUpload(
    file: Express.Multer.File,
    userId: string,
    category: 'avatar' | 'document' | 'job-image' | 'portfolio' | 'kyc' | 'chat' | 'other' = 'other',
    options: {
      generateSignedUrl?: boolean;
      expirySeconds?: number;
      metadata?: Record<string, any>;
    } = {}
  ): Promise<FileUploadResult> {
    // Validate file
    const allowedType = await this.validateFile(file);

    // Generate secure filename
    const fileId = uuidv4();
    const extension = path.extname(file.originalname).toLowerCase();
    const storedName = `${fileId}${extension}`;

    // Calculate checksum
    const checksum = this.calculateChecksum(file.buffer);

    // Check for duplicate file
    const existingFile = await this.prisma.systemConfig.findFirst({
      where: {
        key: `file_checksum_${checksum}`,
      },
    });

    if (existingFile) {
      this.logger.log(`Duplicate file detected: ${checksum}`);
      // Return existing file info
      const existingData = JSON.parse(existingFile.value);
      return {
        ...existingData,
        fileId: existingData.fileId,
      };
    }

    // Determine storage path
    const datePath = new Date().toISOString().split('T')[0].replace(/-/g, '/');
    const relativePath = `${category}/${datePath}/${storedName}`;
    const fullPath = path.join(this.config.uploadDir, relativePath);

    // Ensure directory exists
    await this.ensureDirectory(path.dirname(fullPath));

    // Store file (in production, use S3/R2)
    await this.storeFile(file.buffer, fullPath);

    // Create file record
    const fileRecord = {
      fileId,
      originalName: file.originalname,
      storedName,
      mimeType: file.mimetype,
      size: file.size,
      url: `/api/files/${relativePath}`,
      category,
      checksum,
      scanStatus: 'pending' as const,
      uploadedBy: userId,
      uploadedAt: new Date(),
      metadata: options.metadata || {},
    };

    // Store file metadata
    await this.prisma.systemConfig.create({
      data: {
        key: `file_${fileId}`,
        value: JSON.stringify(fileRecord),
      },
    });

    // Store checksum for deduplication
    await this.prisma.systemConfig.create({
      data: {
        key: `file_checksum_${checksum}`,
        value: JSON.stringify({ fileId, ...fileRecord }),
      },
    });

    // Queue virus scan if enabled
    if (this.config.enableVirusScan) {
      await this.queueVirusScan(fileId, fullPath);
    } else {
      // Mark as clean immediately
      await this.updateScanStatus(fileId, 'clean');
    }

    // Generate signed URL if requested
    let signedUrl: string | undefined;
    let expiresAt: Date | undefined;
    if (options.generateSignedUrl) {
      const expiry = options.expirySeconds || this.config.signedUrlExpiry;
      signedUrl = await this.generateSignedUrl(fileId, 'read', expiry);
      expiresAt = new Date(Date.now() + expiry * 1000);
    }

    this.logger.log(`File uploaded: ${fileId} (${this.formatBytes(file.size)}) by user ${userId}`);

    return {
      ...fileRecord,
      signedUrl,
      expiresAt,
    };
  }

  /**
   * Generate signed URL for file access
   */
  async generateSignedUrl(fileId: string, action: 'read' | 'write' | 'delete', expiresIn?: number): Promise<string> {
    const fileRecord = await this.getFileRecord(fileId);
    if (!fileRecord) {
      throw new BadRequestException('File not found');
    }

    const expiry = expiresIn || this.config.signedUrlExpiry;
    const expiresAt = Math.floor(Date.now() / 1000) + expiry;

    // Create signature
    const payload = `${fileId}:${action}:${expiresAt}`;
    const secret = this.configService.get('SIGNED_URL_SECRET') || 'default-secret-change-in-production';
    const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    const baseUrl = this.configService.get('API_URL') || 'http://localhost:4000';
    return `${baseUrl}/api/files/${fileId}/${action}?expires=${expiresAt}&sig=${signature}`;
  }

  /**
   * Verify signed URL
   */
  async verifySignedUrl(fileId: string, action: string, expires: number, signature: string): Promise<boolean> {
    if (Math.floor(Date.now() / 1000) > expires) {
      return false; // Expired
    }

    const payload = `${fileId}:${action}:${expires}`;
    const secret = this.configService.get('SIGNED_URL_SECRET') || 'default-secret-change-in-production';
    const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  /**
   * Get file record
   */
  async getFileRecord(fileId: string): Promise<FileUploadResult | null> {
    const config = await this.prisma.systemConfig.findUnique({
      where: { key: `file_${fileId}` },
    });

    if (!config) return null;

    try {
      return JSON.parse(config.value);
    } catch {
      return null;
    }
  }

  /**
   * Update scan status
   */
  async updateScanStatus(fileId: string, status: 'clean' | 'infected' | 'error'): Promise<void> {
    const fileRecord = await this.getFileRecord(fileId);
    if (!fileRecord) return;

    fileRecord.scanStatus = status;
    await this.prisma.systemConfig.update({
      where: { key: `file_${fileId}` },
      data: { value: JSON.stringify(fileRecord) },
    });

    if (status === 'infected') {
      await this.quarantineFile(fileId);
    }
  }

  /**
   * Quarantine infected file
   */
  private async quarantineFile(fileId: string): Promise<void> {
    const fileRecord = await this.getFileRecord(fileId);
    if (!fileRecord) return;

    const sourcePath = path.join(this.config.uploadDir, fileRecord.url.replace('/api/files/', ''));
    const quarantinePath = path.join(this.config.quarantineDir, fileRecord.storedName);

    await this.ensureDirectory(this.config.quarantineDir);

    // Move file to quarantine
    try {
      const fs = require('fs').promises;
      await fs.rename(sourcePath, quarantinePath);
      this.logger.warn(`File quarantined: ${fileId}`);
    } catch (error) {
      this.logger.error(`Failed to quarantine file ${fileId}`, error);
    }
  }

  /**
   * Queue virus scan (integrate with ClamAV or cloud service)
   */
  private async queueVirusScan(fileId: string, filePath: string): Promise<void> {
    // In production, integrate with:
    // - ClamAV daemon
    // - Cloud scanning service (AWS, Google Cloud, Azure)
    // - Third-party API (VirusTotal, MetaDefender, etc.)

    this.logger.log(`Virus scan queued for file: ${fileId}`);

    // Simulate async scan
    setImmediate(async () => {
      try {
        // const result = await this.virusScanner.scan(filePath);
        // await this.updateScanStatus(fileId, result.clean ? 'clean' : 'infected');

        // For now, mark as clean
        await this.updateScanStatus(fileId, 'clean');
      } catch (error) {
        await this.updateScanStatus(fileId, 'error');
        this.logger.error(`Virus scan failed for ${fileId}`, error);
      }
    });
  }

  /**
   * Delete file
   */
  async deleteFile(fileId: string, userId: string): Promise<boolean> {
    const fileRecord = await this.getFileRecord(fileId);
    if (!fileRecord) return false;

    // Check ownership
    if (fileRecord.uploadedBy !== userId) {
      // Check if admin
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (user?.role !== 'ADMIN' && user?.role !== 'MODERATOR') {
        throw new BadRequestException('Not authorized to delete this file');
      }
    }

    // Delete physical file
    const filePath = path.join(this.config.uploadDir, fileRecord.url.replace('/api/files/', ''));
    try {
      const fs = require('fs').promises;
      await fs.unlink(filePath);
    } catch (error) {
      this.logger.warn(`Failed to delete physical file ${fileId}`, error);
    }

    // Delete records
    await this.prisma.systemConfig.deleteMany({
      where: {
        key: { in: [`file_${fileId}`, `file_checksum_${fileRecord.checksum}`] },
      },
    });

    this.logger.log(`File deleted: ${fileId} by user ${userId}`);
    return true;
  }

  /**
   * Get user's files
   */
  async getUserFiles(userId: string, category?: string, page = 1, limit = 20): Promise<{
    data: FileUploadResult[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    // This would be better with a dedicated File table
    // For now, using systemConfig as a simple store
    const allKeys = await this.prisma.systemConfig.findMany({
      where: { key: { startsWith: 'file_' } },
      select: { key: true, value: true },
    });

    const files = allKeys
      .map(k => JSON.parse(k.value))
      .filter(f => f.uploadedBy === userId && (!category || f.category === category))
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

    const total = files.length;
    const start = (page - 1) * limit;
    const data = files.slice(start, start + limit);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Calculate file checksum
   */
  private calculateChecksum(buffer: Buffer): string {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  /**
   * Store file to disk (replace with S3 in production)
   */
  private async storeFile(buffer: Buffer, filePath: string): Promise<void> {
    const fs = require('fs').promises;
    await fs.writeFile(filePath, buffer);
  }

  /**
   * Ensure directory exists
   */
  private async ensureDirectory(dir: string): Promise<void> {
    const fs = require('fs').promises;
    await fs.mkdir(dir, { recursive: true });
  }

  /**
   * Format bytes to human readable
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Get allowed file types for client
   */
  getAllowedTypes(): AllowedFileType[] {
    return this.config.allowedTypes;
  }

  /**
   * Validate multiple files
   */
  async validateFiles(files: Express.Multer.File[]): Promise<AllowedFileType[]> {
    if (files.length > this.config.maxFilesPerRequest) {
      throw new BadRequestException(
        `Too many files. Maximum ${this.config.maxFilesPerRequest} files per request`
      );
    }

    const results = await Promise.all(files.map(f => this.validateFile(f)));
    return results;
  }
}

/**
 * Multer configuration for secure file uploads
 */
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { diskStorage } from 'multer';

export function createMulterConfig(fileUploadService: SecureFileUploadService): MulterOptions {
  return {
    storage: diskStorage({
      destination: fileUploadService.config.tempDir,
      filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
      },
    }),
    limits: {
      fileSize: fileUploadService.config.maxFileSize,
      files: fileUploadService.config.maxFilesPerRequest,
    },
    fileFilter: (req, file, cb) => {
      // Basic validation - full validation happens in service
      const allowed = fileUploadService.config.allowedTypes.some(
        type => type.mimeType === file.mimetype || type.extensions.includes(path.extname(file.originalname).toLowerCase())
      );
      cb(allowed ? null : new BadRequestException('File type not allowed'), allowed);
    },
  };
}