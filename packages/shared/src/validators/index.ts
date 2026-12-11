import { z } from 'zod';
import {
  UserRole,
  JobCategory,
  JobStatus,
  BudgetType,
  ApplicationStatus,
  VerificationLevel,
  PaymentProvider,
  PaymentStatus,
  EscrowStatus,
  DisputeStatus,
  DisputeReason,
  RatingType,
  MessageType,
  NotificationType,
  KYCDocumentType,
  SkillVerificationStatus,
  OTPPurpose,
} from '../types';

// Base schemas
export const uuidSchema = z.string().uuid({ message: 'ID invalide' });

export const phoneSchema = z
  .string()
  .min(1, 'Le téléphone est requis')
  .regex(/^(\+229|229)?[0-9]{8}$/, 'Format de téléphone invalide (ex: +229 XX XX XX XX)');

export const emailSchema = z.string().email('Format d\'email invalide');

export const passwordSchema = z
  .string()
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .regex(/[a-z]/, 'Doit contenir une minuscule')
  .regex(/[A-Z]/, 'Doit contenir une majuscule')
  .regex(/[0-9]/, 'Doit contenir un chiffre')
  .regex(/[@$!%*?&]/, 'Doit contenir un caractère spécial');

export const otpSchema = z
  .string()
  .length(6, 'Le code doit contenir 6 chiffres')
  .regex(/^\d{6}$/, 'Le code doit contenir uniquement des chiffres');

// Auth schemas
export const sendOTPSchema = z.object({
  phone: phoneSchema,
  purpose: z.nativeEnum(OTPPurpose),
});

export const verifyOTPSchema = z.object({
  phone: phoneSchema,
  code: otpSchema,
  purpose: z.nativeEnum(OTPPurpose),
});

// Aliases for API compatibility (lowercase 'otp')
export const sendOtpSchema = sendOTPSchema;
export const verifyOtpSchema = verifyOTPSchema;

// Auth response schema
export const authResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    phoneNumber: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.string().nullable(),
    role: z.nativeEnum(UserRole),
    verificationLevel: z.nativeEnum(VerificationLevel),
    isActive: z.boolean(),
    workerProfile: z.object({
      id: z.string(),
      rating: z.number(),
      reviewCount: z.number(),
      completedJobsCount: z.number(),
      isAvailable: z.boolean(),
    }).optional(),
    clientProfile: z.object({
      id: z.string(),
      rating: z.number(),
      reviewCount: z.number(),
      postedJobsCount: z.number(),
    }).optional(),
  }),
  accessToken: z.string(),
  refreshToken: z.string(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token requis'),
});

// User schemas
export const updateProfileSchema = z.object({
  firstName: z.string().min(1, 'Prénom requis').max(50).optional(),
  lastName: z.string().min(1, 'Nom requis').max(50).optional(),
  email: emailSchema.optional().or(z.literal('')),
  avatar: z.string().url().optional().or(z.literal('')),
  dateOfBirth: z.string().datetime().optional(),
  gender: z.string().optional(),
});

// Alias for API compatibility
export const updateUserSchema = updateProfileSchema;

export const workerProfileSchema = z.object({
  bio: z.string().max(1000).optional(),
  skills: z.array(z.string()).max(20).optional(),
  categories: z.array(z.nativeEnum(JobCategory)).max(10).optional(),
  hourlyRate: z.number().positive().optional(),
  dailyRate: z.number().positive().optional(),
  availabilityRadius: z.number().min(1).max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  city: z.string().max(100).optional(),
});

export const clientProfileSchema = z.object({
  companyName: z.string().max(100).optional(),
  companyDescription: z.string().max(1000).optional(),
});

export const verifyIdentitySchema = z.object({
  documentType: z.nativeEnum(KYCDocumentType),
  documentNumber: z.string().min(1, 'Numéro de document requis'),
  frontImage: z.string().url('Image recto requise'),
  backImage: z.string().url().optional(),
  selfieImage: z.string().url('Selfie requis'),
});

export const verifySkillSchema = z.object({
  skill: z.string().min(1, 'Compétence requise'),
  category: z.nativeEnum(JobCategory),
  evidence: z.array(z.string().url()).max(5).optional(),
});

// Job schemas
export const createJobSchema = z.object({
  title: z.string().min(5, 'Titre trop court (min 5 caractères)').max(100),
  description: z.string().min(20, 'Description trop courte (min 20 caractères)').max(5000),
  category: z.nativeEnum(JobCategory),
  subcategory: z.string().max(50).optional(),
  budget: z.number().positive('Le budget doit être positif').min(1000, 'Budget minimum 1000 FCFA'),
  budgetType: z.nativeEnum(BudgetType),
  estimatedDuration: z.number().positive().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().min(5, 'Adresse requise').max(200),
  city: z.string().min(1, 'Ville requise').max(100),
  isUrgent: z.boolean().default(false),
  expiresAt: z.string().datetime().optional(),
});

export const updateJobSchema = createJobSchema.partial().extend({
  status: z.nativeEnum(JobStatus).optional(),
});

export const jobSearchSchema = z.object({
  category: z.nativeEnum(JobCategory).optional(),
  subcategory: z.string().optional(),
  minBudget: z.number().positive().optional(),
  maxBudget: z.number().positive().optional(),
  budgetType: z.nativeEnum(BudgetType).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  radius: z.number().min(1).max(100).optional(),
  isUrgent: z.boolean().optional(),
  search: z.string().max(100).optional(),
  sortBy: z.enum(['createdAt', 'budget', 'urgent']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.number().positive().default(1),
  limit: z.number().positive().max(100).default(20),
});

export const applyToJobSchema = z.object({
  coverLetter: z.string().max(2000).optional(),
  proposedBudget: z.number().positive().optional(),
  proposedDuration: z.number().positive().optional(),
});

export const updateApplicationSchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
});

// Payment schemas
export const createEscrowSchema = z.object({
  jobId: uuidSchema,
  amount: z.number().positive().min(1000),
  paymentProvider: z.nativeEnum(PaymentProvider),
});

export const fundEscrowSchema = z.object({
  paymentReference: z.string().min(1, 'Référence de paiement requise'),
});

// Aliases for API compatibility
export const fundJobSchema = z.object({
  jobId: uuidSchema,
  provider: z.nativeEnum(PaymentProvider),
  phoneNumber: phoneSchema,
  amount: z.number().positive().min(1000),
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
  amount: z.number().positive().min(1000),
  provider: z.nativeEnum(PaymentProvider),
  phoneNumber: phoneSchema,
});

export const releaseEscrowSchema = z.object({
  releaseType: z.enum(['CLIENT_CONFIRM', 'AUTO_RELEASE', 'ADMIN_RELEASE', 'DISPUTE_RESOLUTION']),
  workerAmount: z.number().nonnegative().optional(),
  clientAmount: z.number().nonnegative().optional(),
});

export const disputeEscrowSchema = z.object({
  reason: z.nativeEnum(DisputeReason),
  description: z.string().min(10, 'Description requise (min 10 caractères)').max(2000),
});

// Dispute schemas
export const createDisputeSchema = z.object({
  escrowId: uuidSchema,
  reason: z.nativeEnum(DisputeReason),
  description: z.string().min(10).max(2000),
});

export const addDisputeEvidenceSchema = z.object({
  type: z.enum(['TEXT', 'IMAGE', 'FILE', 'LINK']),
  content: z.string().min(1).max(5000),
  description: z.string().max(500).optional(),
});

export const resolveDisputeSchema = z.object({
  winner: z.enum(['WORKER', 'CLIENT', 'SPLIT']),
  workerAmount: z.number().nonnegative(),
  clientAmount: z.number().nonnegative(),
  reasoning: z.string().min(10).max(2000),
});

// Rating schemas
export const createRatingSchema = z.object({
  jobId: uuidSchema,
  toUserId: uuidSchema,
  type: z.nativeEnum(RatingType),
  score: z.number().min(1).max(5),
  comment: z.string().max(1000).optional(),
  criteria: z.object({
    quality: z.number().min(1).max(5),
    communication: z.number().min(1).max(5),
    timeliness: z.number().min(1).max(5),
    professionalism: z.number().min(1).max(5),
  }),
});

export const respondToRatingSchema = z.object({
  response: z.string().min(1).max(1000),
});

// Chat schemas
export const createConversationSchema = z.object({
  participantIds: z.array(uuidSchema).min(2).max(10),
  jobId: uuidSchema.optional(),
});

export const sendMessageSchema = z.object({
  conversationId: uuidSchema,
  type: z.nativeEnum(MessageType).default(MessageType.TEXT),
  content: z.string().min(1).max(5000),
  metadata: z.record(z.unknown()).optional(),
});

// Notification schemas
export const notificationSchema = z.object({
  userId: uuidSchema,
  type: z.nativeEnum(NotificationType),
  title: z.string().min(1).max(100),
  body: z.string().min(1).max(500),
  data: z.record(z.unknown()).optional(),
  actionUrl: z.string().url().optional(),
});

// Admin schemas
export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
  banReason: z.string().max(500).optional(),
});

export const updateJobStatusSchema = z.object({
  status: z.nativeEnum(JobStatus),
  reason: z.string().max(500).optional(),
});

// Common response schemas
export const paginationSchema = z.object({
  page: z.number().positive().default(1),
  limit: z.number().positive().max(100).default(20),
  total: z.number().nonnegative(),
  totalPages: z.number().nonnegative(),
  hasNext: z.boolean(),
  hasPrev: z.boolean(),
});

export const apiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: z
      .object({
        code: z.string(),
        message: z.string(),
        details: z.record(z.unknown()).optional(),
      })
      .optional(),
    meta: paginationSchema.optional(),
  });

export const paginatedResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    data: z.array(dataSchema),
    meta: paginationSchema,
  });

// Alias for API compatibility
export const jobFiltersSchema = jobSearchSchema;

// Job response schema for API documentation
export const jobResponseSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  workerId: z.string().nullable(),
  title: z.string(),
  description: z.string(),
  category: z.nativeEnum(JobCategory),
  subcategory: z.string().nullable(),
  status: z.nativeEnum(JobStatus),
  budget: z.number(),
  budgetType: z.nativeEnum(BudgetType),
  estimatedDuration: z.number().nullable(),
  latitude: z.number(),
  longitude: z.number(),
  address: z.string(),
  city: z.string(),
  isUrgent: z.boolean(),
  expiresAt: z.date().nullable(),
  startedAt: z.date().nullable(),
  completedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  client: z.object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    profilePhotoUrl: z.string().nullable(),
  }).optional(),
  selectedWorker: z.object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    profilePhotoUrl: z.string().nullable(),
  }).optional(),
  categoryEntity: z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    icon: z.string().nullable(),
  }).optional(),
  _count: z.object({
    applications: z.number(),
  }).optional(),
  escrowAccount: z.object({
    id: z.string(),
    status: z.string(),
    amount: z.number(),
  }).optional(),
  rating: z.object({
    id: z.string(),
    score: z.number(),
  }).optional(),
  dispute: z.object({
    id: z.string(),
    status: z.string(),
  }).optional(),
});