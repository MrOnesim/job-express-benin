/**
 * Job Express Bénin - GDPR/LOPDP Benin Compliance Service
 * Data export, deletion, consent management, privacy rights
 */

import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { UserRole, UserStatus, Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

export interface ConsentRecord {
  id: string;
  userId: string;
  purpose: ConsentPurpose;
  granted: boolean;
  grantedAt?: Date;
  revokedAt?: Date;
  version: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

export type ConsentPurpose =
  | 'essential'           // Required for service operation
  | 'analytics'           // Usage analytics
  | 'marketing'           // Marketing communications
  | 'personalization'     // Personalized recommendations
  | 'third_party_sharing' // Sharing with partners
  | 'profiling'           // Automated profiling
  | 'location_tracking'   // Location-based services
  | 'chat_storage';       // Chat message storage

export interface DataExportRequest {
  id: string;
  userId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  requestedAt: Date;
  completedAt?: Date;
  downloadUrl?: string;
  expiresAt?: Date;
  format: 'json' | 'csv' | 'pdf';
  categories?: DataCategory[];
}

export type DataCategory =
  | 'profile'
  | 'jobs'
  | 'applications'
  | 'messages'
  | 'transactions'
  | 'ratings'
  | 'notifications'
  | 'consents'
  | 'audit_logs'
  | 'all';

export interface DeletionRequest {
  id: string;
  userId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  requestedAt: Date;
  processedAt?: Date;
  reason?: string;
  confirmToken?: string;
  confirmExpiresAt?: Date;
}

export interface PrivacyPolicyVersion {
  version: string;
  effectiveDate: Date;
  content: string;
  requiredConsents: ConsentPurpose[];
}

@Injectable()
export class GDPRComplianceService {
  private readonly logger = new Logger(GDPRComplianceService.name);
  private readonly encryptionKey: string;

  // Current privacy policy version
  private readonly currentPolicyVersion = '2.0.0';
  private readonly policyEffectiveDate = new Date('2024-01-01');

  // Data retention periods (in days)
  private readonly retentionPeriods: Record<string, number> = {
    profile: 365 * 7, // 7 years after account deletion
    jobs: 365 * 3,
    applications: 365 * 3,
    messages: 365 * 2,
    transactions: 365 * 10, // Financial records - longer retention
    ratings: 365 * 3,
    notifications: 365,
    consents: 365 * 7,
    audit_logs: 365 * 7,
  };

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.encryptionKey = configService.get('GDPR_ENCRYPTION_KEY') || 'default-key-change-in-production';
  }

  /**
   * Record user consent
   */
  async recordConsent(params: {
    userId: string;
    purpose: ConsentPurpose;
    granted: boolean;
    version?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, any>;
  }): Promise<ConsentRecord> {
    const version = params.version || this.currentPolicyVersion;
    const consentId = uuidv4();

    const existingConsent = await this.getConsent(params.userId, params.purpose);

    let consent: ConsentRecord;

    if (existingConsent) {
      // Update existing consent
      consent = {
        ...existingConsent,
        granted: params.granted,
        grantedAt: params.granted ? new Date() : existingConsent.grantedAt,
        revokedAt: !params.granted ? new Date() : undefined,
        version,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        metadata: { ...existingConsent.metadata, ...params.metadata },
      };
    } else {
      // Create new consent record
      consent = {
        id: consentId,
        userId: params.userId,
        purpose: params.purpose,
        granted: params.granted,
        grantedAt: params.granted ? new Date() : undefined,
        revokedAt: !params.granted ? new Date() : undefined,
        version,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        metadata: params.metadata,
      };
    }

    // Store consent
    await this.prisma.systemConfig.upsert({
      where: { key: `consent_${params.userId}_${params.purpose}` },
      update: { value: JSON.stringify(consent) },
      create: { key: `consent_${params.userId}_${params.purpose}`, value: JSON.stringify(consent) },
    });

    // Log consent change
    await this.prisma.adminAuditLog.create({
      data: {
        adminId: params.userId,
        action: params.granted ? 'consent.granted' : 'consent.revoked',
        entityType: 'Consent',
        entityId: consentId,
        newData: {
          purpose: params.purpose,
          version,
          granted: params.granted,
        },
      },
    });

    this.logger.log(`Consent ${params.granted ? 'granted' : 'revoked'}: ${params.purpose} for user ${params.userId}`);

    return consent;
  }

  /**
   * Get user consent for a purpose
   */
  async getConsent(userId: string, purpose: ConsentPurpose): Promise<ConsentRecord | null> {
    const config = await this.prisma.systemConfig.findUnique({
      where: { key: `consent_${userId}_${purpose}` },
    });

    if (!config) return null;

    try {
      return JSON.parse(config.value);
    } catch {
      return null;
    }
  }

  /**
   * Get all user consents
   */
  async getAllConsents(userId: string): Promise<ConsentRecord[]> {
    const allKeys = await this.prisma.systemConfig.findMany({
      where: { key: { startsWith: `consent_${userId}_` } },
      select: { value: true },
    });

    return allKeys.map(k => JSON.parse(k.value));
  }

  /**
   * Check if user has given consent for a purpose
   */
  async hasConsent(userId: string, purpose: ConsentPurpose): Promise<boolean> {
    const consent = await this.getConsent(userId, purpose);
    return consent?.granted === true && !consent?.revokedAt;
  }

  /**
   * Get required consents for current policy
   */
  getRequiredConsents(): ConsentPurpose[] {
    return ['essential']; // Essential is always required
  }

  /**
   * Get optional consents
   */
  getOptionalConsents(): ConsentPurpose[] {
    return [
      'analytics',
      'marketing',
      'personalization',
      'third_party_sharing',
      'profiling',
      'location_tracking',
      'chat_storage',
    ];
  }

  /**
   * Check if user needs to re-consent (policy updated)
   */
  async needsReconsent(userId: string): Promise<{ needed: boolean; purposes: ConsentPurpose[] }> {
    const consents = await this.getAllConsents(userId);
    const outdatedPurposes: ConsentPurpose[] = [];

    for (const purpose of this.getOptionalConsents()) {
      const consent = consents.find(c => c.purpose === purpose);
      if (!consent || consent.version !== this.currentPolicyVersion) {
        outdatedPurposes.push(purpose);
      }
    }

    return {
      needed: outdatedPurposes.length > 0,
      purposes: outdatedPurposes,
    };
  }

  /**
   * Request data export
   */
  async requestDataExport(params: {
    userId: string;
    format?: 'json' | 'csv' | 'pdf';
    categories?: DataCategory[];
  }): Promise<DataExportRequest> {
    const exportId = uuidv4();
    const format = params.format || 'json';
    const categories = params.categories || ['all'];

    const exportRequest: DataExportRequest = {
      id: exportId,
      userId: params.userId,
      status: 'pending',
      requestedAt: new Date(),
      format,
      categories,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    };

    await this.prisma.systemConfig.create({
      data: {
        key: `export_${exportId}`,
        value: JSON.stringify(exportRequest),
      },
    });

    // Log export request
    await this.prisma.adminAuditLog.create({
      data: {
        adminId: params.userId,
        action: 'data.export_requested',
        entityType: 'DataExport',
        entityId: exportId,
        newData: { format, categories },
      },
    });

    // Process export asynchronously
    this.processDataExport(exportId).catch(err =>
      this.logger.error(`Export ${exportId} failed`, err)
    );

    return exportRequest;
  }

  /**
   * Process data export
   */
  private async processDataExport(exportId: string): Promise<void> {
    const exportRequest = await this.getExportRequest(exportId);
    if (!exportRequest) return;

    try {
      await this.prisma.systemConfig.update({
        where: { key: `export_${exportId}` },
        data: { value: JSON.stringify({ ...exportRequest, status: 'processing' }) },
      });

      const userData = await this.collectUserData(exportRequest.userId, exportRequest.categories);

      // Generate export file
      const fileContent = this.formatExport(userData, exportRequest.format);
      const checksum = crypto.createHash('sha256').update(fileContent).digest('hex');

      // Store file (in production, upload to secure storage)
      const fileName = `export_${exportId}.${exportRequest.format}`;
      const filePath = path.join(this.configService.get('EXPORT_DIR') || './exports', fileName);

      await this.ensureDirectory(path.dirname(filePath));
      const fs = require('fs').promises;
      await fs.writeFile(filePath, fileContent);

      // Generate signed download URL
      const downloadUrl = await this.generateExportDownloadUrl(exportId, fileName);

      // Update export request
      await this.prisma.systemConfig.update({
        where: { key: `export_${exportId}` },
        data: {
          value: JSON.stringify({
            ...exportRequest,
            status: 'completed',
            completedAt: new Date(),
            downloadUrl,
            checksum,
          })
        },
      });

      // Log completion
      await this.prisma.adminAuditLog.create({
        data: {
          adminId: exportRequest.userId,
          action: 'data.export_completed',
          entityType: 'DataExport',
          entityId: exportId,
          newData: { fileName, checksum, format: exportRequest.format },
        },
      });

      this.logger.log(`Data export completed: ${exportId} for user ${exportRequest.userId}`);
    } catch (error) {
      await this.prisma.systemConfig.update({
        where: { key: `export_${exportId}` },
        data: { value: JSON.stringify({ ...exportRequest, status: 'failed' }) },
      });
      throw error;
    }
  }

  /**
   * Collect all user data for export
   */
  private async collectUserData(userId: string, categories: DataCategory[]): Promise<Record<string, any>> {
    const includeAll = categories.includes('all');
    const data: Record<string, any> = {};

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        candidateProfile: true,
        employerProfile: true,
        workerProfile: true,
        clientProfile: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    // Profile data
    if (includeAll || categories.includes('profile')) {
      const { password, ...safeUser } = user;
      data.profile = safeUser;
    }

    // Jobs
    if (includeAll || categories.includes('jobs')) {
      data.jobs = await this.prisma.job.findMany({
        where: { clientId: userId },
        include: { category: true, applications: true, ratings: true },
      });
    }

    // Applications
    if (includeAll || categories.includes('applications')) {
      data.applications = await this.prisma.application.findMany({
        where: { workerId: userId },
        include: { job: true, ratings: true },
      });
    }

    // Messages
    if (includeAll || categories.includes('messages')) {
      data.messages = await this.prisma.message.findMany({
        where: { OR: [{ senderId: userId }, { receiverId: userId }] },
        include: { conversation: true },
      });
    }

    // Transactions
    if (includeAll || categories.includes('transactions')) {
      data.transactions = await this.prisma.transaction.findMany({
        where: { userId },
        include: { job: true, application: true },
      });
    }

    // Ratings
    if (includeAll || categories.includes('ratings')) {
      data.ratingsGiven = await this.prisma.rating.findMany({
        where: { fromUserId: userId },
        include: { job: true, toUser: true },
      });
      data.ratingsReceived = await this.prisma.rating.findMany({
        where: { toUserId: userId },
        include: { job: true, fromUser: true },
      });
    }

    // Notifications
    if (includeAll || categories.includes('notifications')) {
      data.notifications = await this.prisma.notification.findMany({
        where: { userId },
      });
    }

    // Consents
    if (includeAll || categories.includes('consents')) {
      data.consents = await this.getAllConsents(userId);
    }

    // Audit logs
    if (includeAll || categories.includes('audit_logs')) {
      data.auditLogs = await this.prisma.adminAuditLog.findMany({
        where: { adminId: userId },
        orderBy: { createdAt: 'desc' },
        take: 1000,
      });
    }

    return data;
  }

  /**
   * Format export data
   */
  private formatExport(data: Record<string, any>, format: 'json' | 'csv' | 'pdf'): string {
    switch (format) {
      case 'json':
        return JSON.stringify(data, null, 2);
      case 'csv':
        return this.convertToCSV(data);
      case 'pdf':
        return this.convertToPDF(data);
      default:
        return JSON.stringify(data, null, 2);
    }
  }

  private convertToCSV(data: Record<string, any>): string {
    // Simplified CSV conversion
    const lines: string[] = [];
    for (const [category, records] of Object.entries(data)) {
      if (Array.isArray(records) && records.length > 0) {
        lines.push(`=== ${category.toUpperCase()} ===`);
        const headers = Object.keys(records[0]);
        lines.push(headers.join(','));
        for (const record of records) {
          lines.push(headers.map(h => JSON.stringify(record[h] || '')).join(','));
        }
        lines.push('');
      }
    }
    return lines.join('\n');
  }

  private convertToPDF(data: Record<string, any>): string {
    // Return JSON for now - in production use PDFKit or similar
    return JSON.stringify(data, null, 2);
  }

  /**
   * Get export request status
   */
  async getExportRequest(exportId: string): Promise<DataExportRequest | null> {
    const config = await this.prisma.systemConfig.findUnique({
      where: { key: `export_${exportId}` },
    });

    if (!config) return null;

    try {
      return JSON.parse(config.value);
    } catch {
      return null;
    }
  }

  /**
   * Generate secure download URL for export
   */
  private async generateExportDownloadUrl(exportId: string, fileName: string): Promise<string> {
    const expiresAt = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60; // 7 days
    const payload = `${exportId}:${fileName}:${expiresAt}`;
    const signature = crypto.createHmac('sha256', this.encryptionKey).update(payload).digest('hex');

    const baseUrl = this.configService.get('API_URL') || 'http://localhost:4000';
    return `${baseUrl}/api/gdpr/export/${exportId}/download?file=${fileName}&expires=${expiresAt}&sig=${signature}`;
  }

  /**
   * Verify export download URL
   */
  async verifyExportDownloadUrl(exportId: string, fileName: string, expires: number, signature: string): Promise<boolean> {
    if (Math.floor(Date.now() / 1000) > expires) return false;

    const payload = `${exportId}:${fileName}:${expires}`;
    const expectedSignature = crypto.createHmac('sha256', this.encryptionKey).update(payload).digest('hex');

    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  }

  /**
   * Request account deletion (Right to be Forgotten)
   */
  async requestDeletion(params: {
    userId: string;
    reason?: string;
  }): Promise<DeletionRequest> {
    const deletionId = uuidv4();
    const confirmToken = crypto.randomBytes(32).toString('hex');

    const deletionRequest: DeletionRequest = {
      id: deletionId,
      userId: params.userId,
      status: 'pending',
      requestedAt: new Date(),
      reason: params.reason,
      confirmToken,
      confirmExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours to confirm
    };

    await this.prisma.systemConfig.create({
      data: {
        key: `deletion_${deletionId}`,
        value: JSON.stringify(deletionRequest),
      },
    });

    // Log deletion request
    await this.prisma.adminAuditLog.create({
      data: {
        adminId: params.userId,
        action: 'data.deletion_requested',
        entityType: 'DeletionRequest',
        entityId: deletionId,
        newData: { reason: params.reason },
      },
    });

    // Send confirmation email (implement email service)
    // await this.emailService.sendDeletionConfirmation(params.userId, confirmToken);

    this.logger.log(`Deletion requested: ${deletionId} for user ${params.userId}`);

    return deletionRequest;
  }

  /**
   * Confirm and process account deletion
   */
  async confirmDeletion(deletionId: string, confirmToken: string): Promise<DeletionRequest> {
    const deletionRequest = await this.getDeletionRequest(deletionId);
    if (!deletionRequest) {
      throw new NotFoundException('Deletion request not found');
    }

    if (deletionRequest.status !== 'pending') {
      throw new BadRequestException('Deletion request already processed');
    }

    if (deletionRequest.confirmToken !== confirmToken) {
      throw new BadRequestException('Invalid confirmation token');
    }

    if (deletionRequest.confirmExpiresAt && deletionRequest.confirmExpiresAt < new Date()) {
      throw new BadRequestException('Confirmation token expired');
    }

    // Process deletion
    await this.processDeletion(deletionId);

    return { ...deletionRequest, status: 'completed', processedAt: new Date() };
  }

  /**
   * Process account deletion (anonymize/delete data)
   */
  private async processDeletion(deletionId: string): Promise<void> {
    const deletionRequest = await this.getDeletionRequest(deletionId);
    if (!deletionRequest) return;

    const userId = deletionRequest.userId;

    try {
      await this.prisma.systemConfig.update({
        where: { key: `deletion_${deletionId}` },
        data: { value: JSON.stringify({ ...deletionRequest, status: 'processing' }) },
      });

      // Use transaction for atomicity
      await this.prisma.$transaction(async (tx) => {
        // 1. Anonymize user profile
        await tx.user.update({
          where: { id: userId },
          data: {
            email: `deleted_${userId}@deleted.local`,
            phone: null,
            firstName: 'Deleted',
            lastName: 'User',
            avatar: null,
            status: UserStatus.BANNED,
            isVerified: false,
            isActive: false,
            password: 'DELETED',
            emailVerifiedAt: null,
            lastLoginAt: null,
          },
        });

        // 2. Delete or anonymize related data based on retention policies
        // Keep financial records for legal compliance
        // Anonymize messages
        await tx.message.updateMany({
          where: { OR: [{ senderId: userId }, { receiverId: userId }] },
          data: { content: '[Message deleted by user request]' },
        });

        // Anonymize ratings
        await tx.rating.updateMany({
          where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
          data: { comment: null },
        });

        // Delete notifications
        await tx.notification.deleteMany({ where: { userId } });

        // Delete saved jobs
        await tx.savedJob.deleteMany({ where: { userId } });

        // Delete conversations where user is only participant
        const userConversations = await tx.conversation.findMany({
          where: { participantIds: { has: userId } },
        });

        for (const conv of userConversations) {
          const otherParticipants = conv.participantIds.filter(id => id !== userId);
          if (otherParticipants.length === 0) {
            await tx.message.deleteMany({ where: { conversationId: conv.id } });
            await tx.conversation.delete({ where: { id: conv.id } });
          } else {
            await tx.conversation.update({
              where: { id: conv.id },
              data: { participantIds: otherParticipants },
            });
          }
        }

        // Delete consents
        await tx.systemConfig.deleteMany({
          where: { key: { startsWith: `consent_${userId}_` } },
        });

        // Delete behavior profiles
        await tx.systemConfig.deleteMany({
          where: { key: `behavior_profile_${userId}` },
        });

        // Revoke all refresh tokens
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      });

      // Update deletion request
      await this.prisma.systemConfig.update({
        where: { key: `deletion_${deletionId}` },
        data: { value: JSON.stringify({ ...deletionRequest, status: 'completed', processedAt: new Date() }) },
      });

      // Log completion
      await this.prisma.adminAuditLog.create({
        data: {
          adminId: userId,
          action: 'data.deletion_completed',
          entityType: 'DeletionRequest',
          entityId: deletionId,
        },
      });

      this.logger.log(`Account deletion completed: ${deletionId} for user ${userId}`);
    } catch (error) {
      await this.prisma.systemConfig.update({
        where: { key: `deletion_${deletionId}` },
        data: { value: JSON.stringify({ ...deletionRequest, status: 'failed' }) },
      });
      throw error;
    }
  }

  /**
   * Get deletion request
   */
  async getDeletionRequest(deletionId: string): Promise<DeletionRequest | null> {
    const config = await this.prisma.systemConfig.findUnique({
      where: { key: `deletion_${deletionId}` },
    });

    if (!config) return null;

    try {
      return JSON.parse(config.value);
    } catch {
      return null;
    }
  }

  /**
   * Cancel deletion request
   */
  async cancelDeletion(deletionId: string, userId: string): Promise<void> {
    const deletionRequest = await this.getDeletionRequest(deletionId);
    if (!deletionRequest || deletionRequest.userId !== userId) {
      throw new NotFoundException('Deletion request not found');
    }

    if (deletionRequest.status !== 'pending') {
      throw new BadRequestException('Cannot cancel processed deletion request');
    }

    await this.prisma.systemConfig.update({
      where: { key: `deletion_${deletionId}` },
      data: { value: JSON.stringify({ ...deletionRequest, status: 'cancelled' }) },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        adminId: userId,
        action: 'data.deletion_cancelled',
        entityType: 'DeletionRequest',
        entityId: deletionId,
      },
    });
  }

  /**
   * Get privacy policy
   */
  getPrivacyPolicy(): PrivacyPolicyVersion {
    return {
      version: this.currentPolicyVersion,
      effectiveDate: this.policyEffectiveDate,
      content: await this.getPolicyContent(),
      requiredConsents: this.getRequiredConsents(),
    };
  }

  private async getPolicyContent(): Promise<string> {
    // In production, load from file or database
    return `
# Job Express Bénin Privacy Policy v${this.currentPolicyVersion}
Effective: ${this.policyEffectiveDate.toLocaleDateString()}

## 1. Data Controller
Job Express Bénin, registered in Benin...

## 2. Data We Collect
- Account information (name, email, phone)
- Profile data (skills, experience, CV)
- Job postings and applications
- Messages and communications
- Payment and transaction data
- Device and usage analytics

## 3. Legal Basis (LOPDP Benin)
- Consent (Article 7)
- Contract performance (Article 6)
- Legal obligation (Article 8)
- Legitimate interests (Article 9)

## 4. Your Rights (LOPDP Articles 12-22)
- Right to access
- Right to rectification
- Right to erasure
- Right to restriction
- Right to portability
- Right to object
- Rights regarding automated decisions

## 5. Data Retention
${Object.entries(this.retentionPeriods).map(([cat, days]) => `- ${cat}: ${days} days`).join('\n')}

## 6. International Transfers
Data may be processed in Benin and EU (adequate protection)

## 7. Contact
DPO: dpo@jobexpress.bj
    `.trim();
  }

  /**
   * Ensure directory exists
   */
  private async ensureDirectory(dir: string): Promise<void> {
    const fs = require('fs').promises;
    await fs.mkdir(dir, { recursive: true });
  }

  /**
   * Get compliance statistics
   */
  async getComplianceStats(): Promise<{
    totalConsents: number;
    consentsByPurpose: Record<string, { granted: number; revoked: number }>;
    pendingExports: number;
    pendingDeletions: number;
    completedExports: number;
    completedDeletions: number;
  }> {
    // Aggregate from system configs
    const allKeys = await this.prisma.systemConfig.findMany({
      where: { key: { startsWith: 'consent_' } },
      select: { value: true },
    });

    const consentsByPurpose: Record<string, { granted: number; revoked: number }> = {};

    for (const key of allKeys) {
      try {
        const consent = JSON.parse(key.value);
        if (!consentsByPurpose[consent.purpose]) {
          consentsByPurpose[consent.purpose] = { granted: 0, revoked: 0 };
        }
        if (consent.granted && !consent.revokedAt) {
          consentsByPurpose[consent.purpose].granted++;
        } else {
          consentsByPurpose[consent.purpose].revoked++;
        }
      } catch {}
    }

    const exportKeys = await this.prisma.systemConfig.findMany({
      where: { key: { startsWith: 'export_' } },
      select: { value: true },
    });

    const deletionKeys = await this.prisma.systemConfig.findMany({
      where: { key: { startsWith: 'deletion_' } },
      select: { value: true },
    });

    let pendingExports = 0, completedExports = 0;
    for (const key of exportKeys) {
      try {
        const exp = JSON.parse(key.value);
        if (exp.status === 'pending' || exp.status === 'processing') pendingExports++;
        if (exp.status === 'completed') completedExports++;
      } catch {}
    }

    let pendingDeletions = 0, completedDeletions = 0;
    for (const key of deletionKeys) {
      try {
        const del = JSON.parse(key.value);
        if (del.status === 'pending' || del.status === 'processing') pendingDeletions++;
        if (del.status === 'completed') completedDeletions++;
      } catch {}
    }

    return {
      totalConsents: allKeys.length,
      consentsByPurpose,
      pendingExports,
      pendingDeletions,
      completedExports,
      completedDeletions,
    };
  }
}