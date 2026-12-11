/**
 * Job Express Bénin - Auth Integration Tests with Testcontainers
 * Tests authentication flows with real database
 */

import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'
import { PostgreSqlContainer } from '@testcontainers/postgresql'
import * as bcrypt from 'bcrypt'
import * as jwt from 'jsonwebtoken'

import { AppModule } from '../../src/app.module'
import { AuthService } from '../../src/auth/auth.service'
import { UsersService } from '../../src/users/users.service'
import { RegisterDto } from '../../src/auth/dto/register.dto'
import { LoginDto } from '../../src/auth/dto/login.dto'

describe('Auth Integration Tests (Testcontainers)', () => {
  let app: INestApplication
  let prisma: PrismaClient
  let authService: AuthService
  let usersService: UsersService
  let postgresContainer: PostgreSqlContainer

  const JWT_SECRET = 'test-jwt-secret-for-integration-tests'
  const JWT_REFRESH_SECRET = 'test-refresh-secret-for-integration-tests'

  beforeAll(async () => {
    // Start PostgreSQL container
    postgresContainer = new PostgreSqlContainer('postgres:15-alpine')
      .withDatabase('job_express_benin_test')
      .withUsername('postgres')
      .withPassword('postgres')
      .withExposedPorts(5432)

    await postgresContainer.start()

    // Set DATABASE_URL for Prisma
    process.env.DATABASE_URL = postgresContainer.getConnectionUri()
    process.env.JWT_SECRET = JWT_SECRET
    process.env.JWT_REFRESH_SECRET = JWT_REFRESH_SECRET

    // Create NestJS app
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleFixture.createNestApplication()
    await app.init()

    prisma = moduleFixture.get(PrismaClient)
    authService = moduleFixture.get(AuthService)
    usersService = moduleFixture.get(UsersService)

    // Run migrations
    await prisma.$executeRaw`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`
  }, 120000)

  afterAll(async () => {
    await app.close()
    await prisma.$disconnect()
    await postgresContainer.stop()
  }, 30000)

  beforeEach(async () => {
    // Clean database before each test
    await prisma.refreshToken.deleteMany()
    await prisma.user.deleteMany()
  })

  describe('User Registration', () => {
    const validRegisterDto: RegisterDto = {
      email: 'newuser@test.com',
      password: 'SecurePass123!',
      firstName: 'New',
      lastName: 'User',
      role: 'CANDIDATE',
      phone: '+229 01 23 45 67',
    }

    it('should register a new candidate', async () => {
      const result = await authService.register(validRegisterDto)

      expect(result).toBeDefined()
      expect(result.user).toBeDefined()
      expect(result.user.email).toBe(validRegisterDto.email)
      expect(result.user.firstName).toBe(validRegisterDto.firstName)
      expect(result.user.lastName).toBe(validRegisterDto.lastName)
      expect(result.user.role).toBe('CANDIDATE')
      expect(result.user.isActive).toBe(true)
      expect(result.user.emailVerified).toBe(false)
      expect(result.accessToken).toBeDefined()
      expect(result.refreshToken).toBeDefined()
    })

    it('should register a new employer', async () => {
      const employerDto: RegisterDto = {
        ...validRegisterDto,
        email: 'employer@test.com',
        role: 'EMPLOYER',
      }

      const result = await authService.register(employerDto)

      expect(result.user.role).toBe('EMPLOYER')
    })

    it('should hash password before storing', async () => {
      await authService.register(validRegisterDto)

      const user = await prisma.user.findUnique({
        where: { email: validRegisterDto.email },
      })

      expect(user).toBeDefined()
      expect(user!.password).not.toBe(validRegisterDto.password)

      const isValid = await bcrypt.compare(validRegisterDto.password, user!.password)
      expect(isValid).toBe(true)
    })

    it('should reject duplicate email', async () => {
      await authService.register(validRegisterDto)

      await expect(authService.register(validRegisterDto)).rejects.toThrow(
        'Email already registered'
      )
    })

    it('should reject invalid email format', async () => {
      const invalidDto = { ...validRegisterDto, email: 'invalid-email' }

      await expect(authService.register(invalidDto)).rejects.toThrow()
    })

    it('should reject weak password', async () => {
      const weakDto = { ...validRegisterDto, password: 'weak' }

      await expect(authService.register(weakDto)).rejects.toThrow()
    })

    it('should reject missing required fields', async () => {
      const incompleteDto = { ...validRegisterDto }
      delete (incompleteDto as any).firstName

      await expect(authService.register(incompleteDto as RegisterDto)).rejects.toThrow()
    })
  })

  describe('User Login', () => {
    const testUser = {
      email: 'logintest@test.com',
      password: 'LoginPass123!',
      firstName: 'Login',
      lastName: 'Test',
      role: 'CANDIDATE' as const,
    }

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 10)
      await prisma.user.create({
        data: {
          ...testUser,
          password: hashedPassword,
        },
      })
    })

    it('should login with valid credentials', async () => {
      const loginDto: LoginDto = {
        email: testUser.email,
        password: testUser.password,
      }

      const result = await authService.login(loginDto)

      expect(result).toBeDefined()
      expect(result.user.email).toBe(testUser.email)
      expect(result.accessToken).toBeDefined()
      expect(result.refreshToken).toBeDefined()
    })

    it('should reject invalid password', async () => {
      const loginDto: LoginDto = {
        email: testUser.email,
        password: 'WrongPassword123!',
      }

      await expect(authService.login(loginDto)).rejects.toThrow('Invalid credentials')
    })

    it('should reject non-existent user', async () => {
      const loginDto: LoginDto = {
        email: 'nonexistent@test.com',
        password: 'AnyPass123!',
      }

      await expect(authService.login(loginDto)).rejects.toThrow('Invalid credentials')
    })

    it('should reject inactive user', async () => {
      await prisma.user.update({
        where: { email: testUser.email },
        data: { isActive: false },
      })

      const loginDto: LoginDto = {
        email: testUser.email,
        password: testUser.password,
      }

      await expect(authService.login(loginDto)).rejects.toThrow('Account is deactivated')
    })

    it('should generate valid JWT tokens', async () => {
      const loginDto: LoginDto = {
        email: testUser.email,
        password: testUser.password,
      }

      const result = await authService.login(loginDto)

      // Verify access token
      const accessPayload = jwt.verify(result.accessToken, JWT_SECRET) as any
      expect(accessPayload.sub).toBeDefined()
      expect(accessPayload.email).toBe(testUser.email)
      expect(accessPayload.role).toBe('CANDIDATE')
      expect(accessPayload.type).toBe('access')

      // Verify refresh token
      const refreshPayload = jwt.verify(result.refreshToken, JWT_REFRESH_SECRET) as any
      expect(refreshPayload.sub).toBe(accessPayload.sub)
      expect(refreshPayload.type).toBe('refresh')
    })
  })

  describe('Token Refresh', () => {
    let userId: string
    let refreshToken: string

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('RefreshPass123!', 10)
      const user = await prisma.user.create({
        data: {
          email: 'refreshtest@test.com',
          password: hashedPassword,
          firstName: 'Refresh',
          lastName: 'Test',
          role: 'CANDIDATE',
        },
      })
      userId = user.id

      // Generate a valid refresh token
      refreshToken = jwt.sign(
        { sub: userId, type: 'refresh' },
        JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
      )

      // Store in database
      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      })
    })

    it('should refresh access token with valid refresh token', async () => {
      const result = await authService.refreshTokens(refreshToken)

      expect(result).toBeDefined()
      expect(result.accessToken).toBeDefined()
      expect(result.refreshToken).toBeDefined()

      // Verify new access token
      const payload = jwt.verify(result.accessToken, JWT_SECRET) as any
      expect(payload.sub).toBe(userId)
      expect(payload.type).toBe('access')
    })

    it('should reject expired refresh token', async () => {
      const expiredToken = jwt.sign(
        { sub: userId, type: 'refresh' },
        JWT_REFRESH_SECRET,
        { expiresIn: '-1h' }
      )

      await expect(authService.refreshTokens(expiredToken)).rejects.toThrow()
    })

    it('should reject revoked refresh token', async () => {
      // Revoke the token
      await prisma.refreshToken.update({
        where: { token: refreshToken },
        data: { revoked: true },
      })

      await expect(authService.refreshTokens(refreshToken)).rejects.toThrow()
    })

    it('should reject non-existent refresh token', async () => {
      const fakeToken = jwt.sign(
        { sub: 'fake-id', type: 'refresh' },
        JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
      )

      await expect(authService.refreshTokens(fakeToken)).rejects.toThrow()
    })

    it('should rotate refresh token on refresh', async () => {
      const result = await authService.refreshTokens(refreshToken)

      // Old token should be revoked
      const oldToken = await prisma.refreshToken.findUnique({
        where: { token: refreshToken },
      })
      expect(oldToken!.revoked).toBe(true)

      // New token should exist
      const newToken = await prisma.refreshToken.findUnique({
        where: { token: result.refreshToken },
      })
      expect(newToken).toBeDefined()
      expect(newToken!.revoked).toBe(false)
    })
  })

  describe('Logout', () => {
    let userId: string
    let refreshToken: string

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('LogoutPass123!', 10)
      const user = await prisma.user.create({
        data: {
          email: 'logouttest@test.com',
          password: hashedPassword,
          firstName: 'Logout',
          lastName: 'Test',
          role: 'CANDIDATE',
        },
      })
      userId = user.id

      refreshToken = jwt.sign(
        { sub: userId, type: 'refresh' },
        JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
      )

      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      })
    })

    it('should revoke refresh token on logout', async () => {
      await authService.logout(refreshToken)

      const token = await prisma.refreshToken.findUnique({
        where: { token: refreshToken },
      })
      expect(token!.revoked).toBe(true)
    })

    it('should revoke all user tokens on logoutAll', async () => {
      // Create multiple tokens
      const tokens = []
      for (let i = 0; i < 3; i++) {
        const token = jwt.sign(
          { sub: userId, type: 'refresh', device: `device-${i}` },
          JWT_REFRESH_SECRET,
          { expiresIn: '7d' }
        )
        await prisma.refreshToken.create({
          data: {
            token,
            userId,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        })
        tokens.push(token)
      }

      await authService.logoutAll(userId)

      for (const token of tokens) {
        const stored = await prisma.refreshToken.findUnique({ where: { token } })
        expect(stored!.revoked).toBe(true)
      }
    })
  })

  describe('Password Validation', () => {
    it('should enforce minimum length', async () => {
      const dto = {
        email: 'test@test.com',
        password: 'Short1!',
        firstName: 'Test',
        lastName: 'User',
        role: 'CANDIDATE' as const,
      }

      await expect(authService.register(dto)).rejects.toThrow()
    })

    it('should require uppercase letter', async () => {
      const dto = {
        email: 'test@test.com',
        password: 'lowercase1!',
        firstName: 'Test',
        lastName: 'User',
        role: 'CANDIDATE' as const,
      }

      await expect(authService.register(dto)).rejects.toThrow()
    })

    it('should require lowercase letter', async () => {
      const dto = {
        email: 'test@test.com',
        password: 'UPPERCASE1!',
        firstName: 'Test',
        lastName: 'User',
        role: 'CANDIDATE' as const,
      }

      await expect(authService.register(dto)).rejects.toThrow()
    })

    it('should require number', async () => {
      const dto = {
        email: 'test@test.com',
        password: 'NoNumbers!',
        firstName: 'Test',
        lastName: 'User',
        role: 'CANDIDATE' as const,
      }

      await expect(authService.register(dto)).rejects.toThrow()
    })

    it('should require special character', async () => {
      const dto = {
        email: 'test@test.com',
        password: 'NoSpecial1',
        firstName: 'Test',
        lastName: 'User',
        role: 'CANDIDATE' as const,
      }

      await expect(authService.register(dto)).rejects.toThrow()
    })
  })

  describe('Email Verification Flow', () => {
    let userId: string

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('VerifyPass123!', 10)
      const user = await prisma.user.create({
        data: {
          email: 'verify@test.com',
          password: hashedPassword,
          firstName: 'Verify',
          lastName: 'Test',
          role: 'CANDIDATE',
          emailVerified: false,
        },
      })
      userId = user.id
    })

    it('should mark email as verified', async () => {
      await usersService.verifyEmail(userId)

      const user = await prisma.user.findUnique({ where: { id: userId } })
      expect(user!.emailVerified).toBe(true)
    })

    it('should generate verification token', async () => {
      const token = await authService.generateEmailVerificationToken(userId)

      expect(token).toBeDefined()
      expect(typeof token).toBe('string')
      expect(token.length).toBeGreaterThan(20)
    })

    it('should verify email with valid token', async () => {
      const token = await authService.generateEmailVerificationToken(userId)
      await authService.verifyEmail(token)

      const user = await prisma.user.findUnique({ where: { id: userId } })
      expect(user!.emailVerified).toBe(true)
    })
  })

  describe('Password Reset Flow', () => {
    let userId: string

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('ResetPass123!', 10)
      const user = await prisma.user.create({
        data: {
          email: 'reset@test.com',
          password: hashedPassword,
          firstName: 'Reset',
          lastName: 'Test',
          role: 'CANDIDATE',
        },
      })
      userId = user.id
    })

    it('should generate password reset token', async () => {
      const token = await authService.generatePasswordResetToken(userId)

      expect(token).toBeDefined()
      expect(typeof token).toBe('string')
    })

    it('should reset password with valid token', async () => {
      const token = await authService.generatePasswordResetToken(userId)
      const newPassword = 'NewPass123!'

      await authService.resetPassword(token, newPassword)

      // Verify new password works
      const user = await prisma.user.findUnique({ where: { id: userId } })
      const isValid = await bcrypt.compare(newPassword, user!.password)
      expect(isValid).toBe(true)
    })

    it('should reject reused password', async () => {
      const token = await authService.generatePasswordResetToken(userId)
      const oldPassword = 'ResetPass123!'

      await expect(authService.resetPassword(token, oldPassword)).rejects.toThrow()
    })
  })
})