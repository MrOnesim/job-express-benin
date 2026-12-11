/**
 * Job Express Bénin - Zod Validation Schemas
 * Shared validation schemas for API requests/responses
 */

import { z } from 'zod';
import {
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
} from '../types/enums';

// Base schemas
export const uuidSchema = z.string().uuid();
export const phoneNumberSchema = z.string().regex(/^\+?[1-9]\d{7,14}$/);
export const frenchPhoneSchema = z.string().regex(/^(\+229|00229)?[0-9]{8}$/);
export const emailSchema = z.string().email();
export const urlSchema = z.string().url();
export const positiveIntSchema = z.number().int().positive();
export const nonNegativeIntSchema = z.number().int().nonnegative();
export const fcfAmountSchema = z.number().int().nonnegative(); // FCFA amounts
export const ratingScoreSchema = z.number().min(1).max(5);
export const coordinatesSchema = z.tuple([z.number(), z.number()]); // [lng, lat]

// GeoPoint schema
export const geoPointSchema = z.object({
  type: z.literal('Point'),
  coordinates: coordinatesSchema,
});

// Address schema
export const addressSchema = z.object({
  formatted: z.string().min(5).max(500),
  city: z.string().min(2).max(100),
  district: z.string().max(100).optional(),
  neighborhood: z.string().max(100).optional(),
  landmark: z.string().max(200).optional(),
  coordinates: geoPointSchema,
});

// User schemas
export const createUserSchema = z.object({
  phoneNumber: frenchPhoneSchema,
  email: emailSchema.optional(),
  role: z.nativeEnum(UserRole),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  dateOfBirth: z.string().datetime().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
});

export const updateUserSchema = createUserSchema.partial().omit({ phoneNumber: true, role: true });

export const userResponseSchema = z.object({
  id: uuidSchema,
  phoneNumber: z.string(),
  email: z.string().optional(),
  role: z.nativeEnum(UserRole),
  status: z.nativeEnum(UserStatus),
  verificationLevel: z.nativeEnum(VerificationLevel),
  firstName: z.string(),
  lastName: z.string(),
  profilePhotoUrl: z.string().url().optional(),
  dateOfBirth: z.string().datetime().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  isAvailable: z.boolean(),
  availabilityStatus: z.nativeEnum(AvailabilityStatus),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Worker Profile schemas
export const createWorkerProfileSchema = z.object({
  bio: z.string().max(1000).optional(),
  skills: z.array(z.string().min(1).max(50)).max(20).default([]),
  categories: z.array(z.nativeEnum(JobCategory)).min(1).max(6),
  hourlyRateMin: fcfAmountSchema.optional(),
  hourlyRateMax: fcfAmountSchema.optional(),
  dailyRateMin: fcfAmountSchema.optional(),
  dailyRateMax: fcfAmountSchema.optional(),
  availabilityRadius: z.number().int().min(1).max(100).default(10),
  address: addressSchema.optional(),
  languages: z.array(z.string().min(1).max(10)).max(5).default(['fr']),
  educationLevel: z.enum(['NONE', 'PRIMARY', 'SECONDARY', 'UNIVERSITY', 'VOCATIONAL']).optional(),
});

export const updateWorkerProfileSchema = createWorkerProfileSchema.partial();

export const workerProfileResponseSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  bio: z.string().optional(),
  skills: z.array(z.string()),
  categories: z.array(z.nativeEnum(JobCategory)),
  hourlyRateMin: z.number().optional(),
  hourlyRateMax: z.number().optional(),
  dailyRateMin: z.number().optional(),
  dailyRateMax: z.number().optional(),
  availabilityRadius: z.number().int(),
  currentLocation: geoPointSchema.optional(),
  address: addressSchema.optional(),
  languages: z.array(z.string()),
  educationLevel: z.enum(['NONE', 'PRIMARY', 'SECONDARY', 'UNIVERSITY', 'VOCATIONAL']).optional(),
  idDocumentVerifiedAt: z.string().datetime().optional(),
  criminalRecordCheckedAt: z.string().datetime().optional(),
  rating: z.number(),
  totalReviews: z.number().int(),
  completedJobsCount: z.number().int(),
  cancelledJobsCount: z.number().int(),
  responseTimeMinutes: z.number().int(),
  isAvailableNow: z.boolean(),
  availableSince: z.string().datetime().optional(),
  availableUntil: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Client Profile schemas
export const createClientProfileSchema = z.object({
  companyName: z.string().max(100).optional(),
  companyDescription: z.string().max(2000).optional(),
  companyAddress: addressSchema.optional(),
  companyPhone: frenchPhoneSchema.optional(),
  companyEmail: emailSchema.optional(),
  businessLicenseNumber: z.string().max(50).optional(),
});

export const updateClientProfileSchema = createClientProfileSchema.partial();

export const clientProfileResponseSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  companyName: z.string().optional(),
  companyDescription: z.string().optional(),
  companyAddress: addressSchema.optional(),
  companyPhone: z.string().optional(),
  companyEmail: z.string().optional(),
  businessLicenseVerifiedAt: z.string().datetime().optional(),
  rating: z.number(),
  totalReviews: z.number().int(),
  postedJobsCount: z.number().int(),
  cancelledJobsCount: z.number().int(),
  totalSpent: fcfAmountSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Job schemas
export const createJobSchema = z.object({
  category: z.nativeEnum(JobCategory),
  subcategory: z.string().max(50).optional(),
  title: z.string().min(5).max(100),
  description: z.string().min(20).max(5000),
  requirements: z.string().max(2000).optional(),
  location: addressSchema,
  budget: fcfAmountSchema.min(500), // Minimum 500 FCFA
  budgetType: z.enum(['FIXED', 'HOURLY', 'DAILY', 'NEGOTIABLE']).default('FIXED'),
  estimatedDuration: z.number().int().positive().max(720).optional(), // Max 30 days
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  isUrgent: z.boolean().default(false),
  images: z.array(urlSchema).max(10).default([]),
  requiredSkills: z.array(z.string().min(1).max(50)).max(10).default([]),
  minVerificationLevel: z.nativeEnum(VerificationLevel).default(VerificationLevel.PHONE_VERIFIED),
  maxApplications: z.number().int().positive().max(50).optional(),
});

export const updateJobSchema = createJobSchema.partial().omit({ clientId: true });

export const jobFiltersSchema = z.object({
  category: z.nativeEnum(JobCategory).optional(),
  subcategory: z.string().optional(),
  minBudget: fcfAmountSchema.optional(),
  maxBudget: fcfAmountSchema.optional(),
  budgetType: z.enum(['FIXED', 'HOURLY', 'DAILY', 'NEGOTIABLE']).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  radius: z.number().int().positive().max(100).optional(), // km
  status: z.nativeEnum(JobStatus).optional(),
  isUrgent: z.boolean().optional(),
  startDateFrom: z.string().datetime().optional(),
  startDateTo: z.string().datetime().optional(),
  search: z.string().max(100).optional(),
  sortBy: z.enum(['createdAt', 'budget', 'distance', 'urgent']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(50).default(20),
});

export const jobResponseSchema = z.object({
  id: uuidSchema,
  clientId: uuidSchema,
  category: z.nativeEnum(JobCategory),
  subcategory: z.string().optional(),
  title: z.string(),
  description: z.string(),
  requirements: z.string().optional(),
  location: addressSchema,
  latitude: z.number(),
  longitude: z.number(),
  budget: fcfAmountSchema,
  budgetType: z.enum(['FIXED', 'HOURLY', 'DAILY', 'NEGOTIABLE']),
  estimatedDuration: z.number().int().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  isUrgent: z.boolean(),
  status: z.nativeEnum(JobStatus),
  images: z.array(z.string()),
  requiredSkills: z.array(z.string()),
  minVerificationLevel: z.nativeEnum(VerificationLevel),
  maxApplications: z.number().int().optional(),
  currentApplicationsCount: z.number().int(),
  selectedWorkerId: uuidSchema.optional(),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  cancelledAt: z.string().datetime().optional(),
  cancellationReason: z.string().optional(),
  viewsCount: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Job Application schemas
export const createJobApplicationSchema = z.object({
  jobId: uuidSchema,
  proposedBudget: fcfAmountSchema.optional(),
  proposedStartDate: z.string().datetime().optional(),
  message: z.string().min(10).max(1000),
});

export const updateApplicationStatusSchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
  rejectionReason: z.string().max(500).optional(),
});

export const jobApplicationResponseSchema = z.object({
  id: uuidSchema,
  jobId: uuidSchema,
  workerId: uuidSchema,
  proposedBudget: z.number().optional(),
  proposedStartDate: z.string().datetime().optional(),
  message: z.string(),
  status: z.nativeEnum(ApplicationStatus),
  reviewedAt: z.string().datetime().optional(),
  rejectionReason: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Conversation & Message schemas
export const createConversationSchema = z.object({
  jobId: uuidSchema.optional(),
  participantId: uuidSchema, // The other participant
});

export const sendMessageSchema = z.object({
  conversationId: uuidSchema,
  content: z.string().min(1).max(5000),
  messageType: z.enum(['TEXT', 'IMAGE', 'LOCATION', 'FILE']).default('TEXT'),
  mediaUrl: urlSchema.optional(),
  mediaMetadata: z.record(z.unknown()).optional(),
});

export const messageResponseSchema = z.object({
  id: uuidSchema,
  conversationId: uuidSchema,
  senderId: uuidSchema,
  content: z.string(),
  messageType: z.enum(['TEXT', 'IMAGE', 'LOCATION', 'SYSTEM', 'FILE']),
  mediaUrl: z.string().url().optional(),
  mediaMetadata: z.record(z.unknown()).optional(),
  readAt: z.string().datetime().optional(),
  isSystemMessage: z.boolean(),
  createdAt: z.string().datetime(),
});

export const conversationResponseSchema = z.object({
  id: uuidSchema,
  jobId: uuidSchema.optional(),
  participantIds: z.array(uuidSchema),
  lastMessageAt: z.string().datetime().optional(),
  lastMessagePreview: z.string().optional(),
  unreadCounts: z.record(z.number().int()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Payment schemas
export const fundJobSchema = z.object({
  jobId: uuidSchema,
  provider: z.nativeEnum(PaymentProvider),
  phoneNumber: frenchPhoneSchema,
  amount: fcfAmountSchema.min(500),
});

export const releasePaymentSchema = z.object({
  escrowAccountId: uuidSchema,
  jobId: uuidSchema,
});

export const refundPaymentSchema = z.object({
  escrowAccountId: uuidSchema,
  reason: z.string().min(10).max(500),
});

export const withdrawalSchema = z.object({
  amount: fcfAmountSchema.min(1000), // Min 1000 FCFA
  provider: z.nativeEnum(PaymentProvider),
  phoneNumber: frenchPhoneSchema,
});

export const transactionResponseSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  jobId: uuidSchema.optional(),
  applicationId: uuidSchema.optional(),
  type: z.nativeEnum(TransactionType),
  amount: fcfAmountSchema,
  currency: z.literal('XOF'),
  status: z.nativeEnum(TransactionStatus),
  provider: z.nativeEnum(PaymentProvider),
  providerTransactionId: z.string().optional(),
  description: z.string(),
  processedAt: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
});

export const escrowAccountResponseSchema = z.object({
  id: uuidSchema,
  jobId: uuidSchema,
  clientId: uuidSchema,
  workerId: uuidSchema.optional(),
  amount: fcfAmountSchema,
  currency: z.literal('XOF'),
  status: z.enum(['FUNDED', 'HELD', 'RELEASED', 'REFUNDED', 'DISPUTED']),
  fundedAt: z.string().datetime(),
  releasedAt: z.string().datetime().optional(),
  refundedAt: z.string().datetime().optional(),
  releaseTriggeredBy: z.enum(['CLIENT_CONFIRMATION', 'AUTO_RELEASE', 'ADMIN', 'DISPUTE_RESOLUTION']).optional(),
  createdAt: z.string().datetime(),
});

// Rating schemas
export const createRatingSchema = z.object({
  jobId: uuidSchema,
  toUserId: uuidSchema,
  score: ratingScoreSchema,
  comment: z.string().max(1000).optional(),
  criteria: z.object({
    punctuality: ratingScoreSchema,
    quality: ratingScoreSchema,
    communication: ratingScoreSchema,
    professionalism: ratingScoreSchema,
  }),
  isPublic: z.boolean().default(true),
});

export const ratingResponseSchema = z.object({
  id: uuidSchema,
  jobId: uuidSchema,
  fromUserId: uuidSchema,
  toUserId: uuidSchema,
  score: ratingScoreSchema,
  comment: z.string().optional(),
  criteria: z.object({
    punctuality: ratingScoreSchema,
    quality: ratingScoreSchema,
    communication: ratingScoreSchema,
    professionalism: ratingScoreSchema,
  }),
  isPublic: z.boolean(),
  createdAt: z.string().datetime(),
});

// Dispute schemas
export const createDisputeSchema = z.object({
  jobId: uuidSchema,
  reason: z.string().min(10).max(200),
  description: z.string().min(20).max(2000),
  evidence: z.array(z.object({
    type: z.enum(['PHOTO', 'VIDEO', 'DOCUMENT', 'SCREENSHOT', 'MESSAGE']),
    url: urlSchema,
    description: z.string().max(500).optional(),
  })).max(10).default([]),
});

export const resolveDisputeSchema = z.object({
  resolution: z.object({
    workerAmount: fcfAmountSchema,
    clientAmount: fcfAmountSchema,
    platformFee: fcfAmountSchema,
    decidedBy: z.enum(['ADMIN', 'AUTO', 'MUTUAL_AGREEMENT']),
  }),
  resolutionNote: z.string().min(10).max(1000),
});

export const disputeResponseSchema = z.object({
  id: uuidSchema,
  jobId: uuidSchema,
  escrowAccountId: uuidSchema,
  openedByUserId: uuidSchema,
  reason: z.string(),
  description: z.string(),
  evidence: z.array(z.object({
    id: uuidSchema,
    type: z.enum(['PHOTO', 'VIDEO', 'DOCUMENT', 'SCREENSHOT', 'MESSAGE']),
    url: z.string(),
    description: z.string().optional(),
    uploadedAt: z.string().datetime(),
    uploadedByUserId: uuidSchema,
  })),
  status: z.nativeEnum(DisputeStatus),
  assignedAdminId: uuidSchema.optional(),
  resolvedAt: z.string().datetime().optional(),
  resolution: z.object({
    workerAmount: fcfAmountSchema,
    clientAmount: fcfAmountSchema,
    platformFee: fcfAmountSchema,
    decidedBy: z.enum(['ADMIN', 'AUTO', 'MUTUAL_AGREEMENT']),
  }).optional(),
  resolutionNote: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Notification schemas
export const notificationResponseSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  type: z.nativeEnum(NotificationType),
  title: z.string(),
  body: z.string(),
  data: z.record(z.unknown()).optional(),
  readAt: z.string().datetime().optional(),
  actionUrl: z.string().optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']),
  createdAt: z.string().datetime(),
});

// Availability schemas
export const toggleAvailabilitySchema = z.object({
  isAvailable: z.boolean(),
  availableUntil: z.string().datetime().optional(),
});

export const availabilitySessionResponseSchema = z.object({
  id: uuidSchema,
  workerId: uuidSchema,
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().optional(),
  location: geoPointSchema.optional(),
  jobsViewed: z.number().int(),
  applicationsSent: z.number().int(),
});

// Auth schemas
export const sendOtpSchema = z.object({
  phoneNumber: frenchPhoneSchema,
  purpose: z.enum(['REGISTRATION', 'LOGIN', 'PHONE_CHANGE', 'PASSWORD_RESET']),
});

export const verifyOtpSchema = z.object({
  phoneNumber: frenchPhoneSchema,
  code: z.string().length(6).regex(/^\d{6}$/),
  purpose: z.enum(['REGISTRATION', 'LOGIN', 'PHONE_CHANGE', 'PASSWORD_RESET']),
});

export const authResponseSchema = z.object({
  user: userResponseSchema,
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int(),
});

// Admin schemas
export const adminUserFiltersSchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  verificationLevel: z.nativeEnum(VerificationLevel).optional(),
  search: z.string().max(100).optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(50),
});

export const adminJobFiltersSchema = z.object({
  status: z.nativeEnum(JobStatus).optional(),
  category: z.nativeEnum(JobCategory).optional(),
  clientId: uuidSchema.optional(),
  workerId: uuidSchema.optional(),
  search: z.string().max(100).optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(50),
});

export const adminStatsResponseSchema = z.object({
  totalUsers: z.number().int(),
  totalWorkers: z.number().int(),
  totalClients: z.number().int(),
  activeWorkers: z.number().int(),
  activeClients: z.number().int(),
  totalJobs: z.number().int(),
  publishedJobs: z.number().int(),
  completedJobs: z.number().int(),
  totalTransactions: z.number().int(),
  totalVolume: fcfAmountSchema,
  pendingDisputes: z.number().int(),
  averageRating: z.number(),
  registrationTrend: z.array(z.object({
    date: z.string(),
    value: z.number().int(),
  })),
  jobTrend: z.array(z.object({
    date: z.string(),
    value: z.number().int(),
  })),
  revenueTrend: z.array(z.object({
    date: z.string(),
    value: fcfAmountSchema,
  })),
});

// Pagination
export const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
});

export const paginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    data: z.array(itemSchema),
    meta: z.object({
      total: z.number().int(),
      page: z.number().int(),
      limit: z.number().int(),
      totalPages: z.number().int(),
      hasNext: z.boolean(),
      hasPrev: z.boolean(),
    }),
  });

// Export types
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserResponse = z.infer<typeof userResponseSchema>;

export type CreateWorkerProfileInput = z.infer<typeof createWorkerProfileSchema>;
export type UpdateWorkerProfileInput = z.infer<typeof updateWorkerProfileSchema>;
export type WorkerProfileResponse = z.infer<typeof workerProfileResponseSchema>;

export type CreateClientProfileInput = z.infer<typeof createClientProfileSchema>;
export type UpdateClientProfileInput = z.infer<typeof updateClientProfileSchema>;
export type ClientProfileResponse = z.infer<typeof clientProfileResponseSchema>;

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
export type JobFilters = z.infer<typeof jobFiltersSchema>;
export type JobResponse = z.infer<typeof jobResponseSchema>;

export type CreateJobApplicationInput = z.infer<typeof createJobApplicationSchema>;
export type UpdateApplicationStatusInput = z.infer<typeof updateApplicationStatusSchema>;
export type JobApplicationResponse = z.infer<typeof jobApplicationResponseSchema>;

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type MessageResponse = z.infer<typeof messageResponseSchema>;
export type ConversationResponse = z.infer<typeof conversationResponseSchema>;

export type FundJobInput = z.infer<typeof fundJobSchema>;
export type ReleasePaymentInput = z.infer<typeof releasePaymentSchema>;
export type RefundPaymentInput = z.infer<typeof refundPaymentSchema>;
export type WithdrawalInput = z.infer<typeof withdrawalSchema>;
export type TransactionResponse = z.infer<typeof transactionResponseSchema>;
export type EscrowAccountResponse = z.infer<typeof escrowAccountResponseSchema>;

export type CreateRatingInput = z.infer<typeof createRatingSchema>;
export type RatingResponse = z.infer<typeof ratingResponseSchema>;

export type CreateDisputeInput = z.infer<typeof createDisputeSchema>;
export type ResolveDisputeInput = z.infer<typeof resolveDisputeSchema>;
export type DisputeResponse = z.infer<typeof disputeResponseSchema>;

export type NotificationResponse = z.infer<typeof notificationResponseSchema>;

export type ToggleAvailabilityInput = z.infer<typeof toggleAvailabilitySchema>;
export type AvailabilitySessionResponse = z.infer<typeof availabilitySessionResponseSchema>;

export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;

export type AdminUserFilters = z.infer<typeof adminUserFiltersSchema>;
export type AdminJobFilters = z.infer<typeof adminJobFiltersSchema>;
export type AdminStatsResponse = z.infer<typeof adminStatsResponseSchema>;