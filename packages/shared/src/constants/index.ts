// Shared constants for Job Express Bénin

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
  ReleaseTrigger,
} from '../types';

// App constants
export const APP_NAME = 'Job Express Bénin';
export const APP_DESCRIPTION = 'La plateforme de référence pour les petits boulots au Bénin';
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

// Pagination
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// File upload
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
export const ALLOWED_FILE_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOCUMENT_TYPES];

// Avatar
export const AVATAR_SIZES = {
  sm: 32,
  md: 48,
  lg: 64,
  xl: 96,
} as const;

// JWT
export const JWT_ACCESS_TOKEN_EXPIRY = '15m';
export const JWT_REFRESH_TOKEN_EXPIRY = '30d';
export const JWT_ISSUER = 'job-express-benin';
export const JWT_AUDIENCE = 'job-express-benin-users';

// Rate limiting
export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const RATE_LIMIT_MAX_REQUESTS = 100;
export const AUTH_RATE_LIMIT_MAX_REQUESTS = 10;
export const PAYMENT_RATE_LIMIT_MAX_REQUESTS = 20;

// Cache
export const CACHE_TTL_SHORT = 60; // 1 minute
export const CACHE_TTL_MEDIUM = 300; // 5 minutes
export const CACHE_TTL_LONG = 3600; // 1 hour
export const CACHE_TTL_VERY_LONG = 86400; // 24 hours

// Benin specific
export const BENIN_CITIES = [
  'Cotonou',
  'Porto-Novo',
  'Parakou',
  'Djougou',
  'Bohicon',
  'Kandi',
  'Abomey',
  'Natitingou',
  'Lokossa',
  'Ouidah',
  'Save',
  'Bembereke',
  'Bante',
  'Covè',
  'Dassa-Zoume',
  'Glazoue',
  'Ketou',
  'Malaville',
  'Pobe',
  'Sakete',
  'Tchaourou',
] as const;

export const BENIN_PHONE_PREFIX = '+229';
export const BENIN_CURRENCY = 'XOF';
export const BENIN_LOCALE = 'fr-BJ';

// Platform fee
export const PLATFORM_FEE_PERCENTAGE = 10; // 10%
export const MIN_WITHDRAWAL_AMOUNT = 1000; // 1000 FCFA
export const AUTO_RELEASE_HOURS = 48; // 48 hours

// Job categories with icons (matching new JobCategory enum)
export const JOB_CATEGORIES = [
  { key: 'CLEANING', label: 'Ménage & Nettoyage', icon: '🧹', color: 'bg-blue-100 text-blue-800' },
  { key: 'REPAIR', label: 'Réparation & Bricolage', icon: '🔧', color: 'bg-orange-100 text-orange-800' },
  { key: 'GARDENING', label: 'Jardinage & Extérieur', icon: '🌱', color: 'bg-green-100 text-green-800' },
  { key: 'MOVING', label: 'Déménagement & Transport', icon: '📦', color: 'bg-purple-100 text-purple-800' },
  { key: 'CHILDCARE', label: 'Garde d\'enfants', icon: '👶', color: 'bg-pink-100 text-pink-800' },
  { key: 'TUTORING', label: 'Cours & Soutien scolaire', icon: '📚', color: 'bg-indigo-100 text-indigo-800' },
  { key: 'DELIVERY', label: 'Livraison & Courses', icon: '🛒', color: 'bg-teal-100 text-teal-800' },
  { key: 'EVENTS', label: 'Événements & Animation', icon: '🎉', color: 'bg-red-100 text-red-800' },
  { key: 'BEAUTY', label: 'Beauté & Bien-être', icon: '💄', color: 'bg-rose-100 text-rose-800' },
  { key: 'TECH', label: 'Informatique & Tech', icon: '💻', color: 'bg-gray-100 text-gray-800' },
  { key: 'OTHER', label: 'Autres services', icon: '📋', color: 'bg-slate-100 text-slate-800' },
] as const;

export type JobCategoryKey = typeof JOB_CATEGORIES[number]['key'];

// Job status labels
export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  [JobStatus.DRAFT]: 'Brouillon',
  [JobStatus.OPEN]: 'Ouverte',
  [JobStatus.ASSIGNED]: 'Assignée',
  [JobStatus.IN_PROGRESS]: 'En cours',
  [JobStatus.COMPLETED]: 'Terminée',
  [JobStatus.CANCELLED]: 'Annulée',
  [JobStatus.DISPUTED]: 'En litige',
  [JobStatus.PUBLISHED]: 'Publiée',
  [JobStatus.PAUSED]: 'En pause',
  [JobStatus.CLOSED]: 'Fermée',
  [JobStatus.EXPIRED]: 'Expirée',
  [JobStatus.ARCHIVED]: 'Archivée',
};

export const JOB_STATUS_COLORS: Record<JobStatus, string> = {
  [JobStatus.DRAFT]: 'gray',
  [JobStatus.OPEN]: 'green',
  [JobStatus.ASSIGNED]: 'blue',
  [JobStatus.IN_PROGRESS]: 'yellow',
  [JobStatus.COMPLETED]: 'emerald',
  [JobStatus.CANCELLED]: 'red',
  [JobStatus.DISPUTED]: 'orange',
  [JobStatus.PUBLISHED]: 'blue',
  [JobStatus.PAUSED]: 'amber',
  [JobStatus.CLOSED]: 'slate',
  [JobStatus.EXPIRED]: 'gray',
  [JobStatus.ARCHIVED]: 'slate',
};

// Budget type labels
export const BUDGET_TYPE_LABELS: Record<BudgetType, string> = {
  [BudgetType.FIXED]: 'Prix fixe',
  [BudgetType.HOURLY]: 'À l\'heure',
  [BudgetType.DAILY]: 'À la journée',
  [BudgetType.NEGOTIABLE]: 'Négociable',
};

// Application status labels
export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  [ApplicationStatus.PENDING]: 'En attente',
  [ApplicationStatus.ACCEPTED]: 'Acceptée',
  [ApplicationStatus.REJECTED]: 'Rejetée',
  [ApplicationStatus.WITHDRAWN]: 'Retirée',
  [ApplicationStatus.REVIEWING]: 'En examen',
  [ApplicationStatus.SHORTLISTED]: 'Pré-sélectionnée',
  [ApplicationStatus.INTERVIEW_SCHEDULED]: 'Entretien programmé',
  [ApplicationStatus.INTERVIEWED]: 'Entretien passé',
  [ApplicationStatus.OFFERED]: 'Offre faite',
  [ApplicationStatus.HIRED]: 'Embauché',
};

export const APPLICATION_STATUS_COLORS: Record<ApplicationStatus, string> = {
  [ApplicationStatus.PENDING]: 'blue',
  [ApplicationStatus.ACCEPTED]: 'green',
  [ApplicationStatus.REJECTED]: 'red',
  [ApplicationStatus.WITHDRAWN]: 'gray',
  [ApplicationStatus.REVIEWING]: 'amber',
  [ApplicationStatus.SHORTLISTED]: 'indigo',
  [ApplicationStatus.INTERVIEW_SCHEDULED]: 'purple',
  [ApplicationStatus.INTERVIEWED]: 'violet',
  [ApplicationStatus.OFFERED]: 'teal',
  [ApplicationStatus.HIRED]: 'emerald',
};

// Verification level labels
export const VERIFICATION_LEVEL_LABELS: Record<VerificationLevel, string> = {
  [VerificationLevel.NONE]: 'Non vérifié',
  [VerificationLevel.PHONE]: 'Téléphone vérifié',
  [VerificationLevel.IDENTITY]: 'Identité vérifiée',
  [VerificationLevel.SKILLS]: 'Compétences vérifiées',
  [VerificationLevel.FULL]: 'Profil complet',
};

// Payment provider labels
export const PAYMENT_PROVIDER_LABELS: Record<PaymentProvider, string> = {
  [PaymentProvider.MTN]: 'MTN Mobile Money',
  [PaymentProvider.MOOV]: 'Moov Money',
  [PaymentProvider.CELTIIS]: 'Celtiis',
  [PaymentProvider.MTN_MOBILE_MONEY]: 'MTN Mobile Money',
  [PaymentProvider.MOOV_MONEY]: 'Moov Money',
  [PaymentProvider.CELTIIS_CASH]: 'Celtiis Cash',
  [PaymentProvider.FLUTTERWAVE]: 'Flutterwave',
  [PaymentProvider.STRIPE]: 'Stripe',
  [PaymentProvider.MANUAL]: 'Manuel',
};

export const PAYMENT_PROVIDER_USSD: Record<PaymentProvider, string> = {
  [PaymentProvider.MTN]: '*155#',
  [PaymentProvider.MOOV]: '*155#',
  [PaymentProvider.CELTIIS]: '*177#',
  [PaymentProvider.MTN_MOBILE_MONEY]: '*155#',
  [PaymentProvider.MOOV_MONEY]: '*155#',
  [PaymentProvider.CELTIIS_CASH]: '*177#',
  [PaymentProvider.FLUTTERWAVE]: '',
  [PaymentProvider.STRIPE]: '',
  [PaymentProvider.MANUAL]: '',
};

export const PAYMENT_PROVIDER_COLORS: Record<PaymentProvider, string> = {
  [PaymentProvider.MTN]: 'bg-yellow-500',
  [PaymentProvider.MOOV]: 'bg-green-500',
  [PaymentProvider.CELTIIS]: 'bg-blue-500',
  [PaymentProvider.MTN_MOBILE_MONEY]: 'bg-yellow-500',
  [PaymentProvider.MOOV_MONEY]: 'bg-green-500',
  [PaymentProvider.CELTIIS_CASH]: 'bg-blue-500',
  [PaymentProvider.FLUTTERWAVE]: 'bg-purple-500',
  [PaymentProvider.STRIPE]: 'bg-indigo-500',
  [PaymentProvider.MANUAL]: 'bg-gray-500',
};

// Payment status labels
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'En attente',
  [PaymentStatus.PROCESSING]: 'En cours',
  [PaymentStatus.COMPLETED]: 'Complété',
  [PaymentStatus.FAILED]: 'Échoué',
  [PaymentStatus.REFUNDED]: 'Remboursé',
  [PaymentStatus.EXPIRED]: 'Expiré',
};

// Escrow status labels
export const ESCROW_STATUS_LABELS: Record<EscrowStatus, string> = {
  [EscrowStatus.CREATED]: 'Créé',
  [EscrowStatus.FUNDED]: 'Financé',
  [EscrowStatus.HELD]: 'Bloqué',
  [EscrowStatus.RELEASED]: 'Libéré',
  [EscrowStatus.REFUNDED]: 'Remboursé',
  [EscrowStatus.DISPUTED]: 'En litige',
};

export const ESCROW_STATUS_COLORS: Record<EscrowStatus, string> = {
  [EscrowStatus.CREATED]: 'gray',
  [EscrowStatus.FUNDED]: 'blue',
  [EscrowStatus.HELD]: 'amber',
  [EscrowStatus.RELEASED]: 'green',
  [EscrowStatus.REFUNDED]: 'red',
  [EscrowStatus.DISPUTED]: 'orange',
};

// Release trigger labels
export const RELEASE_TRIGGER_LABELS: Record<ReleaseTrigger, string> = {
  [ReleaseTrigger.CLIENT_CONFIRMATION]: 'Confirmation client',
  [ReleaseTrigger.WORKER_COMPLETION]: 'Completion worker',
  [ReleaseTrigger.AUTO_RELEASE]: 'Libération auto',
  [ReleaseTrigger.ADMIN_ACTION]: 'Action admin',
  [ReleaseTrigger.DISPUTE_RESOLUTION]: 'Résolution litige',
};

// Dispute status labels
export const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
  [DisputeStatus.OPEN]: 'Ouvert',
  [DisputeStatus.UNDER_REVIEW]: 'En examen',
  [DisputeStatus.RESOLVED_WORKER]: 'Résolu (Worker)',
  [DisputeStatus.RESOLVED_CLIENT]: 'Résolu (Client)',
  [DisputeStatus.RESOLVED_SPLIT]: 'Résolu (Partagé)',
  [DisputeStatus.CLOSED]: 'Fermé',
};

export const DISPUTE_STATUS_COLORS: Record<DisputeStatus, string> = {
  [DisputeStatus.OPEN]: 'red',
  [DisputeStatus.UNDER_REVIEW]: 'amber',
  [DisputeStatus.RESOLVED_WORKER]: 'green',
  [DisputeStatus.RESOLVED_CLIENT]: 'blue',
  [DisputeStatus.RESOLVED_SPLIT]: 'purple',
  [DisputeStatus.CLOSED]: 'gray',
};

export const DISPUTE_REASON_LABELS: Record<DisputeReason, string> = {
  [DisputeReason.WORK_NOT_DELIVERED]: 'Travail non livré',
  [DisputeReason.POOR_QUALITY]: 'Qualité insuffisante',
  [DisputeReason.PAYMENT_ISSUE]: 'Problème de paiement',
  [DisputeReason.SCOPE_CHANGE]: 'Changement de périmètre',
  [DisputeReason.COMMUNICATION]: 'Problème de communication',
  [DisputeReason.OTHER]: 'Autre',
};

// Rating type labels
export const RATING_TYPE_LABELS: Record<RatingType, string> = {
  [RatingType.JOB]: 'Mission',
  [RatingType.WORKER]: 'Worker',
  [RatingType.CLIENT]: 'Client',
  [RatingType.EMPLOYER_TO_CANDIDATE]: 'Employeur → Candidat',
  [RatingType.CANDIDATE_TO_EMPLOYER]: 'Candidat → Employeur',
};

// Message type labels
export const MESSAGE_TYPE_LABELS: Record<MessageType, string> = {
  [MessageType.TEXT]: 'Texte',
  [MessageType.IMAGE]: 'Image',
  [MessageType.FILE]: 'Fichier',
  [MessageType.SYSTEM]: 'Système',
  [MessageType.LOCATION]: 'Localisation',
};

// Notification type labels
export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  [NotificationType.JOB_CREATED]: 'Nouvelle mission',
  [NotificationType.JOB_ASSIGNED]: 'Mission assignée',
  [NotificationType.APPLICATION_RECEIVED]: 'Nouvelle candidature',
  [NotificationType.APPLICATION_ACCEPTED]: 'Candidature acceptée',
  [NotificationType.APPLICATION_REJECTED]: 'Candidature rejetée',
  [NotificationType.PAYMENT_RECEIVED]: 'Paiement reçu',
  [NotificationType.PAYMENT_RELEASED]: 'Fonds libérés',
  [NotificationType.MESSAGE_RECEIVED]: 'Nouveau message',
  [NotificationType.RATING_RECEIVED]: 'Nouvelle évaluation',
  [NotificationType.DISPUTE_CREATED]: 'Litige créé',
  [NotificationType.DISPUTE_RESOLVED]: 'Litige résolu',
  [NotificationType.VERIFICATION_APPROVED]: 'Vérification approuvée',
  [NotificationType.VERIFICATION_REJECTED]: 'Vérification rejetée',
  [NotificationType.SYSTEM]: 'Système',
  [NotificationType.JOB_APPLICATION]: 'Nouvelle candidature',
  [NotificationType.APPLICATION_STATUS]: 'Statut candidature',
  [NotificationType.NEW_MESSAGE]: 'Nouveau message',
  [NotificationType.JOB_MATCH]: 'Correspondance emploi',
  [NotificationType.PAYMENT]: 'Paiement',
  [NotificationType.REVIEW]: 'Évaluation',
};

// User role labels
export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.WORKER]: 'Worker',
  [UserRole.CLIENT]: 'Client',
  [UserRole.ADMIN]: 'Administrateur',
  [UserRole.CANDIDATE]: 'Candidat',
  [UserRole.EMPLOYER]: 'Employeur',
  [UserRole.MODERATOR]: 'Modérateur',
};

// KYC document type labels
export const KYC_DOCUMENT_TYPE_LABELS: Record<KYCDocumentType, string> = {
  [KYCDocumentType.NATIONAL_ID]: 'Carte d\'identité nationale',
  [KYCDocumentType.PASSPORT]: 'Passeport',
  [KYCDocumentType.DRIVING_LICENSE]: 'Permis de conduire',
  [KYCDocumentType.VOTER_CARD]: 'Carte d\'électeur',
};

// Skill verification status labels
export const SKILL_VERIFICATION_STATUS_LABELS: Record<SkillVerificationStatus, string> = {
  [SkillVerificationStatus.PENDING]: 'En attente',
  [SkillVerificationStatus.APPROVED]: 'Approuvé',
  [SkillVerificationStatus.REJECTED]: 'Rejeté',
};

// Transaction type labels
export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  [TransactionType.ESCROW_FUND]: 'Financement escrow',
  [TransactionType.ESCROW_RELEASE]: 'Libération escrow',
  [TransactionType.ESCROW_REFUND]: 'Remboursement escrow',
  [TransactionType.PLATFORM_FEE]: 'Frais de plateforme',
  [TransactionType.WITHDRAWAL]: 'Retrait',
  [TransactionType.DEPOSIT]: 'Dépôt',
  [TransactionType.ESCROW_DEPOSIT]: 'Dépôt escrow',
  [TransactionType.JOB_POSTING]: 'Publication emploi',
  [TransactionType.FEATURED_JOB]: 'Emploi mis en avant',
  [TransactionType.CANDIDATE_BOOST]: 'Boost candidat',
  [TransactionType.SUBSCRIPTION]: 'Abonnement',
  [TransactionType.COMMISSION]: 'Commission',
};

// Regex patterns
export const REGEX_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_BENIN: /^(\+229|229)?[0-9]{8}$/,
  SLUG: /^[a-z0-9-]+$/,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
  URL: /^https?:\/\/.+/,
} as const;

// HTTP Status codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const;

// Validation messages
export const VALIDATION_MESSAGES = {
  REQUIRED: 'Ce champ est requis',
  EMAIL_INVALID: 'Format d\'email invalide',
  PHONE_INVALID: 'Format de téléphone invalide (ex: +229 XX XX XX XX)',
  PASSWORD_TOO_SHORT: 'Le mot de passe doit contenir au moins 8 caractères',
  PASSWORD_WEAK: 'Le mot de passe doit contenir majuscule, minuscule, chiffre et caractère spécial',
  PASSWORDS_MISMATCH: 'Les mots de passe ne correspondent pas',
  SLUG_INVALID: 'Le slug ne peut contenir que des lettres minuscules, chiffres et tirets',
  URL_INVALID: 'URL invalide',
  FILE_TOO_LARGE: `La taille du fichier ne doit pas dépasser ${MAX_FILE_SIZE / (1024 * 1024)}MB`,
  FILE_TYPE_INVALID: 'Type de fichier non autorisé',
  MIN_LENGTH: (min: number) => `Minimum ${min} caractères requis`,
  MAX_LENGTH: (max: number) => `Maximum ${max} caractères autorisés`,
  MIN_VALUE: (min: number) => `La valeur doit être supérieure ou égale à ${min}`,
  MAX_VALUE: (max: number) => `La valeur doit être inférieure ou égale à ${max}`,
} as const;

// API endpoints
export const API_ENDPOINTS = {
  AUTH: {
    SEND_OTP: '/auth/send-otp',
    VERIFY_OTP: '/auth/verify-otp',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  JOBS: {
    BASE: '/jobs',
    SEARCH: '/jobs/search',
    MY_JOBS: '/jobs/my-jobs',
    MY_APPLICATIONS: '/jobs/my-applications',
    APPLICATIONS: (id: string) => `/jobs/${id}/applications`,
    APPLICATION: (jobId: string, appId: string) => `/jobs/${jobId}/applications/${appId}`,
  },
  USERS: {
    PROFILE: '/users/profile',
    AVATAR: '/users/avatar',
    WORKER: (id: string) => `/users/workers/${id}`,
    CLIENT: (id: string) => `/users/clients/${id}`,
    VERIFY_IDENTITY: '/users/verify-identity',
    VERIFY_SKILLS: '/users/verify-skills',
  },
  PAYMENTS: {
    ESCROW: '/payments/escrow',
    ESCROW_FUND: (id: string) => `/payments/escrow/${id}/fund`,
    ESCROW_RELEASE: (id: string) => `/payments/escrow/${id}/release`,
    ESCROW_DISPUTE: (id: string) => `/payments/escrow/${id}/dispute`,
    MY_ESCROWS: '/payments/escrow/my-escrows',
    WEBHOOK: (provider: string) => `/payments/webhook/${provider}`,
    WITHDRAW: '/payments/withdraw',
    TRANSACTIONS: '/payments/transactions',
  },
  CHAT: {
    CONVERSATIONS: '/chat/conversations',
    MESSAGES: (id: string) => `/chat/conversations/${id}/messages`,
    READ: (id: string) => `/chat/conversations/${id}/read`,
  },
  RATINGS: {
    BASE: '/ratings',
    USER: (id: string) => `/ratings/user/${id}`,
    JOB: (id: string) => `/ratings/job/${id}`,
    RESPOND: (id: string) => `/ratings/${id}/respond`,
  },
  DISPUTES: {
    BASE: '/disputes',
    EVIDENCE: (id: string) => `/disputes/${id}/evidence`,
    RESOLVE: (id: string) => `/disputes/${id}/resolve`,
  },
  NOTIFICATIONS: {
    BASE: '/notifications',
    READ: (id: string) => `/notifications/${id}/read`,
    READ_ALL: '/notifications/read-all',
    UNREAD_COUNT: '/notifications/unread-count',
  },
  ADMIN: {
    STATS: '/admin/stats',
    USERS: '/admin/users',
    JOBS: '/admin/jobs',
    PAYMENTS: '/admin/payments',
    DISPUTES: '/admin/disputes',
    USER_STATUS: (id: string) => `/admin/users/${id}/status`,
    JOB_STATUS: (id: string) => `/admin/jobs/${id}/status`,
    DISPUTE_RESOLVE: (id: string) => `/admin/disputes/${id}/resolve`,
  },
} as const;

// WebSocket events
export const WS_EVENTS = {
  CONNECT: 'connection',
  DISCONNECT: 'disconnect',
  AUTHENTICATE: 'authenticate',
  AUTHENTICATED: 'authenticated',
  AUTH_ERROR: 'auth_error',
  JOIN_CONVERSATION: 'join_conversation',
  LEASE_CONVERSATION: 'leave_conversation',
  NEW_MESSAGE: 'new_message',
  MESSAGE_READ: 'message_read',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',
  NEW_NOTIFICATION: 'new_notification',
  NOTIFICATION_READ: 'notification_read',
  JOB_STATUS_CHANGED: 'job_status_changed',
  NEW_APPLICATION: 'new_application',
  APPLICATION_STATUS_CHANGED: 'application_status_changed',
  ERROR: 'error',
  ESCROW_STATUS_CHANGED: 'escrow_status_changed',
  DISPUTE_CREATED: 'dispute_created',
  DISPUTE_UPDATED: 'dispute_updated',
} as const;

// Local storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'jobexpress_auth_token',
  REFRESH_TOKEN: 'jobexpress_refresh_token',
  USER_PREFERENCES: 'jobexpress_user_preferences',
  RECENT_SEARCHES: 'jobexpress_recent_searches',
  DRAFT_APPLICATION: 'jobexpress_draft_application',
  DRAFT_JOB: 'jobexpress_draft_job',
} as const;

// Utility functions
export function calculatePlatformFee(amount: number): number {
  return Math.round((amount * PLATFORM_FEE_PERCENTAGE) / 100);
}

export function calculateWorkerAmount(amount: number): number {
  return amount - calculatePlatformFee(amount);
}

export function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function formatCFA(amount: number): string {
  return new Intl.NumberFormat('fr-BJ', {
    style: 'currency',
    currency: 'XOF',
    minimumFractionDigits: 0,
  }).format(amount);
}

export function parseCFA(formatted: string): number {
  return parseInt(formatted.replace(/[^\d]/g, ''), 10);
}

export const ERROR_CODES = {
  // Auth
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  OTP_INVALID: 'OTP_INVALID',
  OTP_EXPIRED: 'OTP_EXPIRED',
  PHONE_ALREADY_REGISTERED: 'PHONE_ALREADY_REGISTERED',
  EMAIL_ALREADY_REGISTERED: 'EMAIL_ALREADY_REGISTERED',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',

  // Jobs
  JOB_NOT_FOUND: 'JOB_NOT_FOUND',
  JOB_ALREADY_PUBLISHED: 'JOB_ALREADY_PUBLISHED',
  JOB_NOT_PUBLISHED: 'JOB_NOT_PUBLISHED',
  INVALID_STATE_TRANSITION: 'INVALID_STATE_TRANSITION',
  ALREADY_APPLIED: 'ALREADY_APPLIED',
  APPLICATION_NOT_FOUND: 'APPLICATION_NOT_FOUND',

  // Payments
  ESCROW_NOT_FOUND: 'ESCROW_NOT_FOUND',
  ESCROW_NOT_FUNDED: 'ESCROW_NOT_FUNDED',
  ESCROW_ALREADY_FUNDED: 'ESCROW_ALREADY_FUNDED',
  ESCROW_NOT_IN_RELEASABLE_STATE: 'ESCROW_NOT_IN_RELEASABLE_STATE',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  PAYMENT_FAILED: 'PAYMENT_FAILED',
  WEBHOOK_VERIFICATION_FAILED: 'WEBHOOK_VERIFICATION_FAILED',
  IDEMPOTENCY_KEY_EXISTS: 'IDEMPOTENCY_KEY_EXISTS',
  PROVIDER_ERROR: 'PROVIDER_ERROR',
  INVALID_PROVIDER: 'INVALID_PROVIDER',
  MIN_WITHDRAWAL_NOT_MET: 'MIN_WITHDRAWAL_NOT_MET',

  // Disputes
  DISPUTE_NOT_FOUND: 'DISPUTE_NOT_FOUND',
  DISPUTE_ALREADY_EXISTS: 'DISPUTE_ALREADY_EXISTS',
  DISPUTE_ALREADY_RESOLVED: 'DISPUTE_ALREADY_RESOLVED',
  CANNOT_RAISE_DISPUTE: 'CANNOT_RAISE_DISPUTE',
  INVALID_DISPUTE_EVIDENCE: 'INVALID_DISPUTE_EVIDENCE',

  // Validation
  INVALID_INPUT: 'INVALID_INPUT',
  VALIDATION_ERROR: 'VALIDATION_ERROR',

  // General
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
} as const;