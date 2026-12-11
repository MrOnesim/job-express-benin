/**
 * Job Express Bénin - Encryption Service Unit Tests
 */

import { Test, TestingModule } from '@nestjs/testing'
import { ConfigService } from '@nestjs/config'
import { EncryptionService } from '../encryption.service'

describe('EncryptionService', () => {
  let service: EncryptionService
  let configService: ConfigService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EncryptionService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'ENCRYPTION_MASTER_KEY') return 'test-master-key-32-characters!!'
              return null
            }),
          },
        },
      ],
    }).compile()

    service = module.get<EncryptionService>(EncryptionService)
    configService = module.get<ConfigService>(ConfigService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })

  describe('encrypt/decrypt', () => {
    it('should encrypt and decrypt a string', () => {
      const plaintext = 'sensitive-data-123'
      const context = 'test-context'

      const encrypted = service.encrypt(plaintext, context)
      expect(encrypted).toBeDefined()
      expect(encrypted.encrypted).toBeDefined()
      expect(encrypted.iv).toBeDefined()
      expect(encrypted.tag).toBeDefined()
      expect(encrypted.salt).toBeDefined()
      expect(encrypted.algorithm).toBe('aes-256-gcm')
      expect(encrypted.version).toBe(1)

      const decrypted = service.decrypt(encrypted, context)
      expect(decrypted).toBe(plaintext)
    })

    it('should produce different ciphertext for same plaintext', () => {
      const plaintext = 'test-data'
      const context = 'test'

      const encrypted1 = service.encrypt(plaintext, context)
      const encrypted2 = service.encrypt(plaintext, context)

      expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted)
      expect(encrypted1.iv).not.toBe(encrypted2.iv)
      expect(encrypted1.salt).not.toBe(encrypted2.salt)

      // But both should decrypt to same plaintext
      expect(service.decrypt(encrypted1, context)).toBe(plaintext)
      expect(service.decrypt(encrypted2, context)).toBe(plaintext)
    })

    it('should fail decryption with wrong context', () => {
      const plaintext = 'test-data'
      const encrypted = service.encrypt(plaintext, 'correct-context')

      expect(() => service.decrypt(encrypted, 'wrong-context')).toThrow()
    })

    it('should fail decryption with tampered data', () => {
      const plaintext = 'test-data'
      const encrypted = service.encrypt(plaintext, 'context')

      // Tamper with encrypted data
      const tampered = { ...encrypted, encrypted: encrypted.encrypted + 'x' }
      expect(() => service.decrypt(tampered, 'context')).toThrow()
    })

    it('should handle empty strings', () => {
      const encrypted = service.encrypt('', 'context')
      expect(encrypted).toBe('') // Empty string returns as-is
    })

    it('should handle null/undefined', () => {
      expect(service.encrypt(null as any, 'context')).toBeNull()
      expect(service.encrypt(undefined as any, 'context')).toBeUndefined()
    })
  })

  describe('encryptFields/decryptFields', () => {
    it('should encrypt specified fields in object', () => {
      const data = {
        id: '123',
        email: 'user@example.com',
        phone: '+22912345678',
        name: 'John Doe',
        publicField: 'visible',
      }

      const encrypted = service.encryptFields(data, {
        fields: ['email', 'phone'],
        context: 'user',
      })

      expect(encrypted.id).toBe('123')
      expect(encrypted.publicField).toBe('visible')
      expect(encrypted.email).toBeDefined()
      expect(encrypted.email.encrypted).toBeDefined()
      expect(encrypted.phone).toBeDefined()
      expect(encrypted.phone.encrypted).toBeDefined()
    })

    it('should decrypt specified fields in object', () => {
      const data = {
        id: '123',
        email: service.encrypt('user@example.com', 'user:email'),
        phone: service.encrypt('+22912345678', 'user:phone'),
        name: 'John Doe',
      }

      const decrypted = service.decryptFields(data, {
        fields: ['email', 'phone'],
        context: 'user',
      })

      expect(decrypted.email).toBe('user@example.com')
      expect(decrypted.phone).toBe('+22912345678')
      expect(decrypted.name).toBe('John Doe')
    })

    it('should not modify non-string fields', () => {
      const data = {
        id: 123,
        count: 0,
        flag: true,
        email: 'test@example.com',
      }

      const encrypted = service.encryptFields(data, {
        fields: ['email', 'id', 'count'],
        context: 'test',
      })

      expect(encrypted.id).toBe(123) // Not encrypted (not string)
      expect(encrypted.count).toBe(0) // Not encrypted (not string)
      expect(encrypted.flag).toBe(true) // Not in fields list
      expect(encrypted.email.encrypted).toBeDefined() // Encrypted
    })
  })

  describe('hashForIndex', () => {
    it('should produce deterministic hash for same input', () => {
      const plaintext = 'user@example.com'
      const context = 'email-index'

      const hash1 = service.hashForIndex(plaintext, context)
      const hash2 = service.hashForIndex(plaintext, context)

      expect(hash1).toBe(hash2)
      expect(hash1.length).toBe(64) // SHA-256 hex
    })

    it('should produce different hashes for different contexts', () => {
      const plaintext = 'test'

      const hash1 = service.hashForIndex(plaintext, 'context1')
      const hash2 = service.hashForIndex(plaintext, 'context2')

      expect(hash1).not.toBe(hash2)
    })
  })

  describe('generateToken', () => {
    it('should generate token of specified length', () => {
      const token1 = service.generateToken(16)
      const token2 = service.generateToken(32)
      const token3 = service.generateToken() // default 32

      expect(token1.length).toBe(32) // 16 bytes = 32 hex chars
      expect(token2.length).toBe(64) // 32 bytes = 64 hex chars
      expect(token3.length).toBe(64) // default 32 bytes
    })

    it('should generate unique tokens', () => {
      const tokens = new Set()
      for (let i = 0; i < 100; i++) {
        tokens.add(service.generateToken())
      }
      expect(tokens.size).toBe(100)
    })
  })

  describe('generateApiKey', () => {
    it('should generate API key with prefix', () => {
      const key = service.generateApiKey('jeb')
      expect(key).toMatch(/^jeb_[a-f0-9]{48}$/)
    })

    it('should generate unique API keys', () => {
      const keys = new Set()
      for (let i = 0; i < 100; i++) {
        keys.add(service.generateApiKey())
      }
      expect(keys.size).toBe(100)
    })
  })

  describe('isPIIField', () => {
    it('should identify PII fields', () => {
      expect(service.isPIIField('email')).toBe(true)
      expect(service.isPIIField('phone')).toBe(true)
      expect(service.isPIIField('firstName')).toBe(true)
      expect(service.isPIIField('lastName')).toBe(true)
      expect(service.isPIIField('address')).toBe(true)
      expect(service.isPIIField('nationalId')).toBe(true)
    })

    it('should not identify non-PII fields', () => {
      expect(service.isPIIField('id')).toBe(false)
      expect(service.isPIIField('createdAt')).toBe(false)
      expect(service.isPIIField('status')).toBe(false)
      expect(service.isPIIField('role')).toBe(false)
    })
  })

  describe('getPIIFields', () => {
    it('should return all PII field names', () => {
      const fields = service.getPIIFields()
      expect(fields).toContain('email')
      expect(fields).toContain('phone')
      expect(fields).toContain('firstName')
      expect(fields).toContain('lastName')
      expect(fields.length).toBeGreaterThan(10)
    })
  })
})