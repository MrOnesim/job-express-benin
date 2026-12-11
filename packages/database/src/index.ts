/**
 * Job Express Bénin - Database Package
 * Prisma client export and database utilities
 */

import { PrismaClient } from './generated/client';

// Global Prisma client instance (for development hot-reload)
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// Export Prisma types
export type {
  User,
  WorkerProfile,
  ClientProfile,
  Job,
  JobApplication,
  Conversation,
  Message,
  Transaction,
  EscrowAccount,
  Rating,
  Dispute,
  Notification,
  AvailabilitySession,
  JobCategoryEntity,
  OtpCode,
  AdminAuditLog,
  SystemConfig,
} from './generated/client';

// Export enums
export {
  UserRole,
  UserStatus,
  VerificationLevel,
  JobCategory,
  JobStatus,
  ApplicationStatus,
  TransactionType,
  TransactionStatus,
  PaymentProvider,
  DisputeStatus,
  NotificationType,
  AvailabilityStatus,
  MessageType,
  BudgetType,
  EscrowStatus,
  ReleaseTrigger,
  DisputeEvidenceType,
  ResolutionDecidedBy,
  NotificationPriority,
} from './generated/client';

// Database utilities
export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}

export async function healthCheck(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

// Transaction helper
export async function withTransaction<T>(
  callback: (prisma: PrismaClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(callback, {
    maxWait: 5000,
    timeout: 10000,
  });
}

// Pagination helper
export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export function calculatePagination(params: PaginationParams, total: number): PaginatedResult<unknown>['meta'] {
  const { page, limit } = params;
  const totalPages = Math.ceil(total / limit);

  return {
    total,
    page,
    limit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

export function getPaginationParams(page?: number, limit?: number): PaginationParams {
  return {
    page: Math.max(1, page ?? 1),
    limit: Math.min(100, Math.max(1, limit ?? 20)),
  };
}