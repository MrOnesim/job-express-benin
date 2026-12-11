/**
 * Job Express Bénin - GDPR Compliance Service Unit Tests
 */

import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../prisma/prisma.service'
import { GDPRComplianceService, ConsentPurpose, DataCategory } from '../gdpr-compliance.service'

describe('GDPRComplianceService', () => {
  let service: GDPRComplianceService
  let prismaService: PrismaService
  let configService: ConfigService

  const mockPrisma = {
    systemConfig: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    adminAuditLog: {
      create: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    candidateProfile: {
      findUnique: jest.fn(),
    },
    employerProfile: {
      findUnique: jest.fn(),
    },
    workerProfile: {
      findUnique: jest.fn(),
    },
    clientProfile: {
      findUnique: jest.fn(),
    },
    job: {
      findMany: jest.fn(),
    },
    application: {
      findMany: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
    },
    transaction: {
      findMany: jest.fn(),
    },
    rating: {
      findMany: jest.fn(),
    },
    notification: {
      findMany: jest.fn(),
    },
    savedJob: {
      deleteMany: jest.fn(),
    },
    conversation: {
      findMany: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      updateMany: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(mockPrisma)),
  }

  const mockConfig = {
    get: jest.fn((key: string) => {
      if (key === 'GDPR_ENCRYPTION_KEY') return 'test-encryption-key-32-characters!'
      if (key === 'EXPORT_DIR') return './exports'
      if (key === 'API_URL') return 'http://localhost:4000'
      return null
    }),
  }

  beforeEach(async () => {
    jest.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GDPRComplianceService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile()

    service = module.get<GDPRComplianceService>(GDPRComplianceService)
    prismaService = module.get<PrismaService>(PrismaService)
    configService = module.get<ConfigService>(ConfigService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })

  describe('recordConsent', () => {
    it('should record new consent', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue(null)
      mockPrisma.systemConfig.upsert.mockResolvedValue({})
      mockPrisma.adminAuditLog.create.mockResolvedValue({})

      const consent = await service.recordConsent({
        userId: 'user-123',
        purpose: 'marketing' as ConsentPurpose,
        granted: true,
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
      })

      expect(consent.userId).toBe('user-123')
      expect(consent.purpose).toBe('marketing')
      expect(consent.granted).toBe(true)
      expect(consent.grantedAt).toBeDefined()
      expect(consent.version).toBeDefined()
      expect(mockPrisma.systemConfig.upsert).toHaveBeenCalled()
      expect(mockPrisma.adminAuditLog.create).toHaveBeenCalled()
    })

    it('should update existing consent', async () => {
      const existingConsent = {
        id: 'consent-123',
        userId: 'user-123',
        purpose: 'marketing',
        granted: false,
        version: '1.0.0',
      }

      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify(existingConsent),
      })
      mockPrisma.systemConfig.upsert.mockResolvedValue({})
      mockPrisma.adminAuditLog.create.mockResolvedValue({})

      const consent = await service.recordConsent({
        userId: 'user-123',
        purpose: 'marketing' as ConsentPurpose,
        granted: true,
      })

      expect(consent.granted).toBe(true)
      expect(consent.grantedAt).toBeDefined()
      expect(consent.revokedAt).toBeUndefined()
    })

    it('should handle consent revocation', async () => {
      const existingConsent = {
        id: 'consent-123',
        userId: 'user-123',
        purpose: 'marketing',
        granted: true,
        grantedAt: new Date(),
        version: '1.0.0',
      }

      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify(existingConsent),
      })
      mockPrisma.systemConfig.upsert.mockResolvedValue({})
      mockPrisma.adminAuditLog.create.mockResolvedValue({})

      const consent = await service.recordConsent({
        userId: 'user-123',
        purpose: 'marketing' as ConsentPurpose,
        granted: false,
      })

      expect(consent.granted).toBe(false)
      expect(consent.revokedAt).toBeDefined()
    })
  })

  describe('getConsent', () => {
    it('should return consent if exists', async () => {
      const consent = {
        id: 'consent-123',
        userId: 'user-123',
        purpose: 'analytics',
        granted: true,
        version: '2.0.0',
      }

      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify(consent),
      })

      const result = await service.getConsent('user-123', 'analytics' as ConsentPurpose)
      expect(result).toEqual(consent)
    })

    it('should return null if not exists', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue(null)

      const result = await service.getConsent('user-123', 'analytics' as ConsentPurpose)
      expect(result).toBeNull()
    })
  })

  describe('hasConsent', () => {
    it('should return true for granted consent', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify({
          granted: true,
          revokedAt: null,
        }),
      })

      const result = await service.hasConsent('user-123', 'marketing' as ConsentPurpose)
      expect(result).toBe(true)
    })

    it('should return false for revoked consent', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify({
          granted: true,
          revokedAt: new Date(),
        }),
      })

      const result = await service.hasConsent('user-123', 'marketing' as ConsentPurpose)
      expect(result).toBe(false)
    })

    it('should return false for non-existent consent', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue(null)

      const result = await service.hasConsent('user-123', 'marketing' as ConsentPurpose)
      expect(result).toBe(false)
    })
  })

  describe('getRequiredConsents', () => {
    it('should return essential as required', () => {
      const required = service.getRequiredConsents()
      expect(required).toContain('essential')
      expect(required.length).toBe(1)
    })
  })

  describe('getOptionalConsents', () => {
    it('should return all optional consent purposes', () => {
      const optional = service.getOptionalConsents()
      expect(optional).toContain('analytics')
      expect(optional).toContain('marketing')
      expect(optional).toContain('personalization')
      expect(optional).toContain('third_party_sharing')
      expect(optional).toContain('profiling')
      expect(optional).toContain('location_tracking')
      expect(optional).toContain('chat_storage')
      expect(optional.length).toBe(7)
    })
  })

  describe('needsReconsent', () => {
    it('should return true if consent version outdated', async () => {
      mockPrisma.systemConfig.findMany.mockResolvedValue([
        { value: JSON.stringify({ purpose: 'marketing', granted: true, version: '1.0.0' }) },
      ])

      const result = await service.needsReconsent('user-123')
      expect(result.needed).toBe(true)
      expect(result.purposes).toContain('marketing')
    })

    it('should return false if all consents current', async () => {
      mockPrisma.systemConfig.findMany.mockResolvedValue([
        { value: JSON.stringify({ purpose: 'marketing', granted: true, version: '2.0.0' }) },
        { value: JSON.stringify({ purpose: 'analytics', granted: true, version: '2.0.0' }) },
      ])

      const result = await service.needsReconsent('user-123')
      expect(result.needed).toBe(false)
      expect(result.purposes).toHaveLength(0)
    })
  })

  describe('requestDataExport', () => {
    it('should create export request', async () => {
      mockPrisma.systemConfig.create.mockResolvedValue({})
      mockPrisma.adminAuditLog.create.mockResolvedValue({})

      const exportRequest = await service.requestDataExport({
        userId: 'user-123',
        format: 'json',
        categories: ['profile', 'jobs'],
      })

      expect(exportRequest.userId).toBe('user-123')
      expect(exportRequest.format).toBe('json')
      expect(exportRequest.categories).toEqual(['profile', 'jobs'])
      expect(exportRequest.status).toBe('pending')
      expect(exportRequest.expiresAt).toBeDefined()
      expect(mockPrisma.systemConfig.create).toHaveBeenCalled()
    })

    it('should default to json format and all categories', async () => {
      mockPrisma.systemConfig.create.mockResolvedValue({})
      mockPrisma.adminAuditLog.create.mockResolvedValue({})

      const exportRequest = await service.requestDataExport({
        userId: 'user-123',
      })

      expect(exportRequest.format).toBe('json')
      expect(exportRequest.categories).toEqual(['all'])
    })
  })

  describe('requestDeletion', () => {
    it('should create deletion request with confirmation token', async () => {
      mockPrisma.systemConfig.create.mockResolvedValue({})
      mockPrisma.adminAuditLog.create.mockResolvedValue({})

      const deletionRequest = await service.requestDeletion({
        userId: 'user-123',
        reason: 'User request',
      })

      expect(deletionRequest.userId).toBe('user-123')
      expect(deletionRequest.reason).toBe('User request')
      expect(deletionRequest.status).toBe('pending')
      expect(deletionRequest.confirmToken).toBeDefined()
      expect(deletionRequest.confirmToken.length).toBe(64) // 32 bytes hex
      expect(deletionRequest.confirmExpiresAt).toBeDefined()
      expect(mockPrisma.systemConfig.create).toHaveBeenCalled()
    })
  })

  describe('confirmDeletion', () => {
    it('should process deletion with valid token', async () => {
      const deletionRequest = {
        id: 'del-123',
        userId: 'user-123',
        status: 'pending',
        confirmToken: 'valid-token',
        confirmExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      }

      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify(deletionRequest),
      })
      mockPrisma.systemConfig.update.mockResolvedValue({})
      mockPrisma.user.update.mockResolvedValue({})
      mockPrisma.message.updateMany.mockResolvedValue({})
      mockPrisma.rating.updateMany.mockResolvedValue({})
      mockPrisma.notification.deleteMany.mockResolvedValue({})
      mockPrisma.savedJob.deleteMany.mockResolvedValue({})
      mockPrisma.conversation.findMany.mockResolvedValue([])
      mockPrisma.systemConfig.deleteMany.mockResolvedValue({})
      mockPrisma.refreshToken.updateMany.mockResolvedValue({})
      mockPrisma.adminAuditLog.create.mockResolvedValue({})

      const result = await service.confirmDeletion('del-123', 'valid-token')
      expect(result.status).toBe('completed')
      expect(result.processedAt).toBeDefined()
    })

    it('should reject invalid token', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify({
          id: 'del-123',
          confirmToken: 'valid-token',
          status: 'pending',
          confirmExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        }),
      })

      await expect(service.confirmDeletion('del-123', 'invalid-token'))
        .rejects.toThrow('Invalid confirmation token')
    })

    it('should reject expired token', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify({
          id: 'del-123',
          confirmToken: 'valid-token',
          status: 'pending',
          confirmExpiresAt: new Date(Date.now() - 1000), // Expired
        }),
      })

      await expect(service.confirmDeletion('del-123', 'valid-token'))
        .rejects.toThrow('Confirmation token expired')
    })
  })

  describe('cancelDeletion', () => {
    it('should cancel pending deletion', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify({
          id: 'del-123',
          userId: 'user-123',
          status: 'pending',
        }),
      })
      mockPrisma.systemConfig.update.mockResolvedValue({})
      mockPrisma.adminAuditLog.create.mockResolvedValue({})

      await service.cancelDeletion('del-123', 'user-123')
      expect(mockPrisma.systemConfig.update).toHaveBeenCalledWith({
        where: { key: 'deletion_del-123' },
        data: { value: expect.stringContaining('"status":"cancelled"') },
      })
    })

    it('should reject cancel for non-owner', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify({
          id: 'del-123',
          userId: 'other-user',
          status: 'pending',
        }),
      })

      await expect(service.cancelDeletion('del-123', 'user-123'))
        .rejects.toThrow('Deletion request not found')
    })

    it('should reject cancel for processed deletion', async () => {
      mockPrisma.systemConfig.findUnique.mockResolvedValue({
        value: JSON.stringify({
          id: 'del-123',
          userId: 'user-123',
          status: 'completed',
        }),
      })

      await expect(service.cancelDeletion('del-123', 'user-123'))
        .rejects.toThrow('Cannot cancel processed deletion request')
    })
  })

  describe('getPrivacyPolicy', () => {
    it('should return current policy version', () => {
      const policy = service.getPrivacyPolicy()
      expect(policy.version).toBe('2.0.0')
      expect(policy.effectiveDate).toBeDefined()
      expect(policy.content).toBeDefined()
      expect(policy.requiredConsents).toContain('essential')
    })
  })

  describe('convertToCSV', () => {
    it('should convert data to CSV format', () => {
      const data = {
        profile: [{ id: '1', name: 'John' }, { id: '2', name: 'Jane' }],
        jobs: [{ id: '1', title: 'Developer' }],
      }

      const csv = (service as any).convertToCSV(data)
      expect(csv).toContain('=== PROFILE ===')
      expect(csv).toContain('id,name')
      expect(csv).toContain('1,John')
      expect(csv).toContain('2,Jane')
      expect(csv).toContain('=== JOBS ===')
    })
  })

  describe('Retention Periods', () => {
    it('should have appropriate retention periods', () => {
      const periods = (service as any).retentionPeriods

      expect(periods.transactions).toBe(365 * 10) // 10 years for financial
      expect(periods.profile).toBe(365 * 7) // 7 years
      expect(periods.messages).toBe(365 * 2) // 2 years
      expect(periods.notifications).toBe(365) // 1 year
    })
  })
})