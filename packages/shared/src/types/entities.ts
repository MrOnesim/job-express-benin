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
  TransactionType,
  DisputeStatus,
  DisputeReason,
  RatingType,
  MessageType,
  NotificationType,
  KYCDocumentType,
  SkillVerificationStatus,
  OTPPurpose,
} from './enums';

export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User extends BaseEntity {
  phone: string;
  email?: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  profilePhotoUrl?: string;
  role: UserRole;
  verificationLevel: VerificationLevel;
  isActive: boolean;
  lastLoginAt?: Date;
  fcmToken?: string;
  workerProfile?: WorkerProfile;
  clientProfile?: ClientProfile;
}

export interface WorkerProfile extends BaseEntity {
  userId: string;
  bio?: string;
  skills: string[];
  categories: JobCategory[];
  hourlyRate?: number;
  dailyRate?: number;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  cancelledJobs: number;
  responseTimeMinutes: number;
  isAvailable: boolean;
  availabilityRadius: number;
  latitude?: number;
  longitude?: number;
  city?: string;
  verifiedSkills: VerifiedSkill[];
  portfolio: PortfolioItem[];
}

export interface ClientProfile extends BaseEntity {
  userId: string;
  companyName?: string;
  companyDescription?: string;
  rating: number;
  reviewCount: number;
  postedJobs: number;
  completedJobs: number;
  cancelledJobs: number;
  paymentMethod?: PaymentMethod;
}

export interface VerifiedSkill extends BaseEntity {
  workerProfileId: string;
  skill: string;
  category: JobCategory;
  status: SkillVerificationStatus;
  verifiedAt?: Date;
  verifiedBy?: string;
  evidence?: string[];
}

export interface PortfolioItem extends BaseEntity {
  workerProfileId: string;
  title: string;
  description: string;
  images: string[];
  category: JobCategory;
  completedAt: Date;
}

export interface Job extends BaseEntity {
  clientId: string;
  workerId?: string;
  selectedWorkerId?: string;
  title: string;
  description: string;
  category: JobCategory;
  subcategory?: string;
  status: JobStatus;
  budget: number;
  budgetType: BudgetType;
  estimatedDuration?: number;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  isUrgent: boolean;
  expiresAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  currentApplicationsCount: number;
  client?: User;
  worker?: User;
  applications?: Application[];
  ratings?: Rating[];
  escrow?: Escrow;
  _count?: {
    applications?: number;
  };
}

export interface Application extends BaseEntity {
  jobId: string;
  workerId: string;
  coverLetter?: string;
  proposedBudget?: number;
  proposedDuration?: number;
  status: ApplicationStatus;
  reviewedAt?: Date;
  worker?: User;
  job?: Job;
}

export interface Escrow extends BaseEntity {
  jobId: string;
  clientId: string;
  workerId?: string;
  amount: number;
  platformFee: number;
  status: EscrowStatus;
  paymentProvider?: PaymentProvider;
  paymentReference?: string;
  fundedAt?: Date;
  releasedAt?: Date;
  autoReleaseAt?: Date;
  disputeId?: string;
  transactions?: Transaction[];
}

export interface Transaction extends BaseEntity {
  escrowId: string;
  type: TransactionType;
  amount: number;
  status: PaymentStatus;
  provider?: PaymentProvider;
  providerReference?: string;
  metadata?: Record<string, unknown>;
}

export interface Dispute extends BaseEntity {
  escrowId: string;
  raisedBy: string;
  reason: DisputeReason;
  description: string;
  status: DisputeStatus;
  evidence: DisputeEvidence[];
  resolution?: DisputeResolution;
  resolvedAt?: Date;
  resolvedBy?: string;
}

export interface DisputeEvidence extends BaseEntity {
  disputeId: string;
  submittedBy: string;
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'LINK';
  content: string;
  description?: string;
}

export interface DisputeResolution {
  winner: 'WORKER' | 'CLIENT' | 'SPLIT';
  workerAmount: number;
  clientAmount: number;
  reasoning: string;
}

export interface Rating extends BaseEntity {
  jobId: string;
  fromUserId: string;
  toUserId: string;
  type: RatingType;
  score: number;
  comment?: string;
  criteria: RatingCriteria;
  fromUser?: User;
  toUser?: User;
}

export interface RatingCriteria {
  quality: number;
  communication: number;
  timeliness: number;
  professionalism: number;
}

export interface Message extends BaseEntity {
  conversationId: string;
  senderId: string;
  type: MessageType;
  content: string;
  metadata?: Record<string, unknown>;
  readAt?: Date;
  sender?: User;
}

export interface Conversation extends BaseEntity {
  participantIds: string[];
  jobId?: string;
  lastMessageAt?: Date;
  lastMessage?: string;
  unreadCounts: Record<string, number>;
  participants?: User[];
  job?: Job;
}

export interface Notification extends BaseEntity {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  readAt?: Date;
  actionUrl?: string;
}

export interface KYCDocument extends BaseEntity {
  userId: string;
  type: KYCDocumentType;
  documentNumber: string;
  frontImage: string;
  backImage?: string;
  selfieImage: string;
  status: SkillVerificationStatus;
  verifiedAt?: Date;
  verifiedBy?: string;
  rejectionReason?: string;
}

export interface SkillVerification extends BaseEntity {
  workerProfileId: string;
  skill: string;
  category: JobCategory;
  status: SkillVerificationStatus;
  evidence: string[];
  verifiedAt?: Date;
  verifiedBy?: string;
  rejectionReason?: string;
}

export interface PaymentMethod {
  provider: PaymentProvider;
  phoneNumber: string;
  isDefault: boolean;
  accountName?: string;
}

export interface Location {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: PaginationMeta;
}

export interface JWTPayload {
  sub: string;
  phone: string;
  role: UserRole;
  verificationLevel: VerificationLevel;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenVersion: number;
  iat: number;
  exp: number;
}

export interface OTPData {
  phone: string;
  code: string;
  purpose: OTPPurpose;
  attempts: number;
  expiresAt: Date;
}

export interface SystemConfig {
  key: string;
  value: string;
  description?: string;
}

export interface JobSearchParams {
  category?: string;
  subcategory?: string;
  minBudget?: number;
  maxBudget?: number;
  budgetType?: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  isUrgent?: boolean;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page: number;
  limit: number;
}