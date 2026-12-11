/**
 * Job Express Bénin - Phone Verification Service Unit Tests
 */

import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../prisma/prisma.service'
import { PhoneVerificationService, OTPPurpose } from '../phone-verification.service'
import { VerificationLevel } from '@prisma/client'

describe('PhoneVerificationService', () => {
  let service: PhoneVerificationService
  let prismaService: PrismaService
  let configService: ConfigService

  const mockPrisma = {
    oTP: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    kYCDocument: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    systemConfig: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  }

  const mockConfig = {
    get: jest.fn((key: string) => {
      const configs: Record<string, any> = {
        OTP_LENGTH: 6,
        OTP_EXPIRY_MINUTES: 10,
        OTP_MAX_ATTEMPTS: 3,
        OTP_RESEND_COOLDOWN_MINUTES: 2,
        OTP_DAILY_LIMIT: 10,
        OTP_HOURLY_LIMIT: 3,
      }
      return configs[key] || null
    }),
  }

  beforeEach(async () => {
    jest.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PhoneVerificationService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile()

    service = module.get<PhoneVerificationService>(PhoneVerificationService)
    prismaService = module.get<PrismaService>(PrismaService)
    configService = module.get<ConfigService>(ConfigService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })

  describe('normalizePhone', () => {
    it('should normalize Benin phone numbers', () => {
      // Access private method via type assertion
      const normalizePhone = (service as any).normalizePhone.bind(service)

      expect(normalizePhone('012345678')).toBe('+22912345678')
      expect(normalizePhone('22912345678')).toBe('+22912345678')
      expect(normalizePhone('+22912345678')).toBe('+22912345678')
      expect(normalizePhone('12345678')).toBe('+22912345678')
    })
  })

  describe('generateOTP', () => {
    it('should generate OTP of correct length', () => {
      const generateOTP = (service as any).generateOTP.bind(service)

      const otp = generateOTP()
      expect(otp.length).toBe(6)
      expect(otp).toMatch(/^\d{6}$/)
    })

    it('should generate unique OTPs', () => {
      const generateOTP = (service as any).generateOTP.bind(service)
      const otps = new Set()

      for (let i = 0; i < 100; i++) {
        otps.add(generateOTP())
      }

      expect(otps.size).toBe(100)
    })
  })

  describe('sendOTP', () => {
    const phone = '+22912345678'
    const purpose = OTPPurpose.VERIFY_PHONE
    const userId = 'user-123'

    beforeEach(() => {
      mockPrisma.oTP.count.mockResolvedValue(0) // No rate limit issues
      mockPrisma.user.findUnique.mockResolvedValue(null)
      mockPrisma.oTP.upsert.mockResolvedValue({})
    })

    it('should send OTP successfully', async () => {
      const result = await service.sendOTP(phone, purpose, userId)

      expect(result.success).toBe(true)
      expect(mockPrisma.oTP.upsert).toHaveBeenCalled()
      expect(mockPrisma.oTP.count).toHaveBeenCalledTimes(2) // hourly + daily
    })

    it('should reject when daily limit exceeded', async () => {
      mockPrisma.oTP.count
        .mockResolvedValueOnce(10) // daily limit reached
        .mockResolvedValueOnce(0)  // hourly

      await expect(service.sendOTP(phone, purpose, userId))
        .rejects.toThrow('Daily OTP limit exceeded')
    })

    it('should reject when hourly limit exceeded', async () => {
      mockPrisma.oTP.count
        .mockResolvedValueOnce(5)  // daily ok
        .mockResolvedValueOnce(3)  // hourly limit reached

      await expect(service.sendOTP(phone, purpose, userId))
        .rejects.toThrow('Hourly OTP limit exceeded')
    })

    it('should reject when phone already verified for registration', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        phone: '+22912345678',
        isVerified: true,
      })

      await expect(service.sendOTP(phone, OTPPurpose.REGISTER, userId))
        .rejects.toThrow('Phone number already verified')
    })
  })

  describe('verifyOTP', () => {
    const phone = '+22912345678'
    const code = '123456'
    const purpose = OTPPurpose.VERIFY_PHONE
    const userId = 'user-123'

    beforeEach(() => {
      mockPrisma.oTP.findUnique.mockResolvedValue({
        id: 'otp-123',
        phone,
        code,
        purpose,
        attempts: 0,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes future
      })
      mockPrisma.oTP.delete.mockResolvedValue({})
      mockPrisma.user.update.mockResolvedValue({})
    })

    it('should verify OTP successfully', async () => {
      const result = await service.verifyOTP(phone, code, purpose, userId)

      expect(result.success).toBe(true)
      expect(mockPrisma.oTP.delete).toHaveBeenCalledWith({ where: { id: 'otp-123' } })
      expect(mockPrisma.user.update).toHaveBeenCalled()
    })

    it('should reject invalid OTP', async () => {
      mockPrisma.oTP.findUnique.mockResolvedValue({
        id: 'otp-123',
        phone,
        code: '654321', // Different code
        purpose,
        attempts: 0,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      })
      mockPrisma.oTP.update.mockResolvedValue({})

      await expect(service.verifyOTP(phone, 'wrong-code', purpose, userId))
        .rejects.toThrow('Invalid OTP')

      expect(mockPrisma.oTP.update).toHaveBeenCalledWith({
        where: { id: 'otp-123' },
        data: { attempts: { increment: 1 } },
      })
    })

    it('should reject expired OTP', async () => {
      mockPrisma.oTP.findUnique.mockResolvedValue({
        id: 'otp-123',
        phone,
        code,
        purpose,
        attempts: 0,
        expiresAt: new Date(Date.now() - 1000), // Expired
      })

      await expect(service.verifyOTP(phone, code, purpose, userId))
        .rejects.toThrow('OTP has expired')
    })

    it('should reject after max attempts', async () => {
      mockPrisma.oTP.findUnique.mockResolvedValue({
        id: 'otp-123',
        phone,
        code,
        purpose,
        attempts: 3, // Max attempts reached
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      })

      await expect(service.verifyOTP(phone, code, purpose, userId))
        .rejects.toThrow('Too many failed attempts')
    })
  })

  describe('getVerificationStatus', () => {
    it('should return user verification status', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        isVerified: true,
        verificationLevel: VerificationLevel.PHONE_VERIFIED,
        phoneVerifiedAt: new Date('2024-01-01'),
        identityVerifiedAt: null,
      })

      const status = await service.getVerificationStatus('user-123')

      expect(status.isVerified).toBe(true)
      expect(status.verificationLevel).toBe(VerificationLevel.PHONE_VERIFIED)
      expect(status.phoneVerifiedAt).toBeDefined()
      expect(status.identityVerifiedAt).toBeUndefined()
    })

    it('should throw for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null)

      await expect(service.getVerificationStatus('non-existent'))
        .rejects.toThrow('User not found')
    })
  })

  describe('startIdentityVerification', () => {
    it('should start identity verification for phone-verified user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        verificationLevel: VerificationLevel.PHONE_VERIFIED,
        phoneVerifiedAt: new Date(),
      })
      mockPrisma.kYCDocument.create.mockResolvedValue({})

      const result = await service.startIdentityVerification('user-123', 'NATIONAL_ID', '123456789')

      expect(result.success).toBe(true)
      expect(result.verificationLevel).toBe(VerificationLevel.IDENTITY)
      expect(result.requiresIdentityVerification).toBe(true)
      expect(mockPrisma.kYCDocument.create).toHaveBeenCalled()
    })

    it('should reject if phone not verified', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        verificationLevel: VerificationLevel.NONE,
        phoneVerifiedAt: null,
      })

      await expect(service.startIdentityVerification('user-123', 'NATIONAL_ID', '123456789'))
        .rejects.toThrow('Phone must be verified before identity verification')
    })

    it('should reject if already fully verified', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        verificationLevel: VerificationLevel.FULL,
        phoneVerifiedAt: new Date(),
      })

      await expect(service.startIdentityVerification('user-123', 'NATIONAL_ID', '123456789'))
        .rejects.toThrow('Identity already verified')
    })
  })

  describe('resendOTP', () => {
    it('should respect cooldown period', async () => {
      const phone = '+22912345678'
      const purpose = OTPPurpose.VERIFY_PHONE

      // OTP created 1 minute ago (cooldown is 2 minutes)
      mockPrisma.oTP.findUnique.mockResolvedValue({
        id: 'otp-123',
        createdAt: new Date(Date.now() - 60 * 1000),
      })

      await expect(service.resendOTP(phone, purpose))
        .rejects.toThrow('Please wait')
    })

    it('should allow resend after cooldown', async () => {
      const phone = '+22912345678'
      const purpose = OTPPurpose.VERIFY_PHONE

      // OTP created 3 minutes ago (cooldown is 2 minutes)
      mockPrisma.oTP.findUnique.mockResolvedValue({
        id: 'otp-123',
        createdAt: new Date(Date.now() - 3 * 60 * 1000),
      })

      // Mock sendOTP to succeed
      mockPrisma.oTP.count.mockResolvedValue(0)
      mockPrisma.user.findUnique.mockResolvedValue(null)
      mockPrisma.oTP.upsert.mockResolvedValue({})

      const result = await service.resendOTP(phone, purpose)
      expect(result.success).toBe(true)
    })
  })
})