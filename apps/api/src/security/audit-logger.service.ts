/**
 * Job Express Bénin - Audit Logging Service
 * Comprehensive audit logging for sensitive actions
 */

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

export interface AuditLogEntry {
  userId?: string;
  adminId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldData?: Record<string, any>;
  newData?: Record<string, any>;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'success' | 'failure' | 'attempted';
  errorMessage?: string;
}

export interface AuditLogQuery {
  userId?: string;
  adminId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
  status?: 'success' | 'failure' | 'attempted';
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

@Injectable()
export class AuditLoggerService {
  private readonly logger = new Logger(AuditLoggerService.name);
  private readonly enabled: boolean;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.enabled = configService.get('AUDIT_LOG_ENABLED') !== 'false';
  }

  /**
   * Log an audit entry
   */
  async log(entry: AuditLogEntry): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      await this.prisma.adminAuditLog.create({
        data: {
          adminId: entry.adminId || entry.userId || 'system',
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId || 'unknown',
          oldData: entry.oldData || null,
          newData: entry.newData || null,
        },
      });

      // Also log to application logger for monitoring
      const logLevel = entry.severity === 'critical' ? 'error' :
                       entry.severity === 'high' ? 'warn' : 'log';

      this.logger[logLevel](`AUDIT: ${entry.action} on ${entry.entityType}:${entry.entityId} by ${entry.adminId || entry.userId || 'system'} - ${entry.status}`);
    } catch (error) {
      this.logger.error('Failed to write audit log', error);
      // Don't throw - audit logging should not break the main operation
    }
  }

  /**
   * Log authentication events
   */
  async logAuth(event: {
    type: 'login' | 'logout' | 'login_failed' | 'register' | 'password_reset' | 'email_verify' | 'otp_sent' | 'otp_verified' | 'otp_failed';
    userId?: string;
    email?: string;
    phone?: string;
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
    errorMessage?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    const severity = event.success ? 'low' : 'medium';
    if (event.type === 'login_failed' || event.type === 'otp_failed') {
      // Multiple failures increase severity
    }

    await this.log({
      userId: event.userId,
      action: `auth.${event.type}`,
      entityType: 'User',
      entityId: event.userId || event.email || event.phone || 'unknown',
      newData: {
        email: event.email,
        phone: event.phone,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        ...event.metadata,
      },
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      severity,
      status: event.success ? 'success' : 'failure',
      errorMessage: event.errorMessage,
    });
  }

  /**
   * Log authorization events
   */
  async logAuthorization(event: {
    type: 'permission_denied' | 'role_changed' | 'access_granted' | 'access_revoked';
    userId: string;
    targetUserId?: string;
    resource?: string;
    action?: string;
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
    errorMessage?: string;
  }): Promise<void> {
    await this.log({
      userId: event.userId,
      action: `authz.${event.type}`,
      entityType: 'Authorization',
      entityId: event.targetUserId || event.userId,
      newData: {
        targetUserId: event.targetUserId,
        resource: event.resource,
        action: event.action,
      },
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      severity: event.success ? 'low' : 'high',
      status: event.success ? 'success' : 'failure',
      errorMessage: event.errorMessage,
    });
  }

  /**
   * Log data access events
   */
  async logDataAccess(event: {
    type: 'view' | 'export' | 'download' | 'print';
    userId: string;
    entityType: string;
    entityId: string;
    fields?: string[];
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
  }): Promise<void> {
    await this.log({
      userId: event.userId,
      action: `data.${event.type}`,
      entityType: event.entityType,
      entityId: event.entityId,
      newData: {
        fields: event.fields,
      },
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      severity: event.type === 'export' ? 'high' : 'low',
      status: event.success ? 'success' : 'failure',
    });
  }

  /**
   * Log data modification events
   */
  async logDataModification(event: {
    type: 'create' | 'update' | 'delete' | 'restore';
    userId: string;
    entityType: string;
    entityId: string;
    oldData?: Record<string, any>;
    newData?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
    errorMessage?: string;
  }): Promise<void> {
    await this.log({
      userId: event.userId,
      action: `data.${event.type}`,
      entityType: event.entityType,
      entityId: event.entityId,
      oldData: event.oldData,
      newData: event.newData,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      severity: event.type === 'delete' ? 'high' : 'medium',
      status: event.success ? 'success' : 'failure',
      errorMessage: event.errorMessage,
    });
  }

  /**
   * Log payment/financial events
   */
  async logFinancial(event: {
    type: 'payment_initiated' | 'payment_completed' | 'payment_failed' | 'refund' | 'withdrawal' | 'escrow_created' | 'escrow_released' | 'escrow_refunded' | 'dispute_created' | 'dispute_resolved';
    userId: string;
    amount: number;
    currency: string;
    entityType: 'Transaction' | 'EscrowAccount' | 'Dispute';
    entityId: string;
    provider?: string;
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
    errorMessage?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    await this.log({
      userId: event.userId,
      action: `financial.${event.type}`,
      entityType: event.entityType,
      entityId: event.entityId,
      newData: {
        amount: event.amount,
        currency: event.currency,
        provider: event.provider,
        ...event.metadata,
      },
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      severity: 'high',
      status: event.success ? 'success' : 'failure',
      errorMessage: event.errorMessage,
    });
  }

  /**
   * Log admin actions
   */
  async logAdmin(event: {
    type: 'user_ban' | 'user_unban' | 'user_verify' | 'user_unverify' | 'job_approve' | 'job_reject' | 'job_delete' | 'config_change' | 'role_assign' | 'role_revoke' | 'system_maintenance' | 'data_export' | 'impersonate';
    adminId: string;
    targetUserId?: string;
    entityType: string;
    entityId: string;
    oldData?: Record<string, any>;
    newData?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
    errorMessage?: string;
  }): Promise<void> {
    await this.log({
      adminId: event.adminId,
      action: `admin.${event.type}`,
      entityType: event.entityType,
      entityId: event.entityId,
      oldData: event.oldData,
      newData: event.newData,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      severity: 'critical',
      status: event.success ? 'success' : 'failure',
      errorMessage: event.errorMessage,
    });
  }

  /**
   * Log security events
   */
  async logSecurity(event: {
    type: 'brute_force' | 'suspicious_activity' | 'rate_limit_exceeded' | 'csrf_failure' | 'xss_attempt' | 'sql_injection_attempt' | 'unauthorized_access' | 'privilege_escalation' | 'data_breach_attempt';
    userId?: string;
    ipAddress: string;
    userAgent?: string;
    details: Record<string, any>;
    severity: 'high' | 'critical';
  }): Promise<void> {
    await this.log({
      userId: event.userId,
      action: `security.${event.type}`,
      entityType: 'SecurityEvent',
      entityId: `${event.type}_${Date.now()}`,
      newData: event.details,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      severity: event.severity,
      status: 'attempted',
    });
  }

  /**
   * Query audit logs
   */
  async query(query: AuditLogQuery): Promise<{
    data: any[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 50, 100);
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.userId) where.adminId = query.userId;
    if (query.adminId) where.adminId = query.adminId;
    if (query.action) where.action = { contains: query.action, mode: 'insensitive' };
    if (query.entityType) where.entityType = query.entityType;
    if (query.entityId) where.entityId = query.entityId;
    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = query.startDate;
      if (query.endDate) where.createdAt.lte = query.endDate;
    }

    const [data, total] = await Promise.all([
      this.prisma.adminAuditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.adminAuditLog.count({ where }),
    ]);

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
   * Get audit log statistics
   */
  async getStats(startDate?: Date, endDate?: Date): Promise<{
    totalLogs: number;
    bySeverity: Record<string, number>;
    byAction: Record<string, number>;
    byEntityType: Record<string, number>;
    failedActions: number;
    topUsers: Array<{ userId: string; count: number }>;
  }> {
    const where: any = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [
      totalLogs,
      severityStats,
      actionStats,
      entityTypeStats,
      failedCount,
      topUsers,
    ] = await Promise.all([
      this.prisma.adminAuditLog.count({ where }),
      this.prisma.adminAuditLog.groupBy({
        by: ['action'],
        where,
        _count: true,
        orderBy: { _count: { action: 'desc' } },
        take: 20,
      }),
      this.prisma.adminAuditLog.groupBy({
        by: ['entityType'],
        where,
        _count: true,
        orderBy: { _count: { entityType: 'desc' } },
      }),
      this.prisma.adminAuditLog.count({
        where: { ...where, action: { contains: 'failure', mode: 'insensitive' } },
      }),
      this.prisma.adminAuditLog.groupBy({
        by: ['adminId'],
        where,
        _count: true,
        orderBy: { _count: { adminId: 'desc' } },
        take: 10,
      }),
    ]);

    return {
      totalLogs,
      byAction: Object.fromEntries(severityStats.map(s => [s.action, s._count])),
      byEntityType: Object.fromEntries(entityTypeStats.map(s => [s.entityType, s._count])),
      failedActions: failedCount,
      topUsers: topUsers.map(u => ({ userId: u.adminId, count: u._count })),
      bySeverity: {}, // Would need to parse from action
    };
  }

  /**
   * Extract request context for audit logging
   */
  extractRequestContext(req: Request): {
    ipAddress: string;
    userAgent: string;
    userId?: string;
  } {
    return {
      ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
      userId: (req as any).user?.id,
    };
  }
}

/**
 * Decorator for automatic audit logging
 */
export const AUDIT_LOG_KEY = 'audit_log';

export interface AuditLogOptions {
  action: string;
  entityType: string;
  entityIdParam?: string; // Parameter name for entity ID
  getOldData?: (req: Request) => Promise<Record<string, any> | undefined>;
  getNewData?: (req: Request, result: any) => Promise<Record<string, any> | undefined>;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

export function AuditLog(options: AuditLogOptions) {
  return (target: Object, propertyKey: string, descriptor: TypedPropertyDescriptor<any>) => {
    Reflect.defineMetadata(AUDIT_LOG_KEY, options, descriptor.value);
    return descriptor;
  };
}