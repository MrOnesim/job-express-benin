/**
 * Job Express Bénin - E2E Test Setup
 * Global setup for end-to-end tests
 */

import { INestApplication } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { PrismaClient } from '@prisma/client'
import * as request from 'supertest'
import { AppModule } from '../src/app.module'
import { ConfigService } from '@nestjs/config'

// Global test variables
let app: INestApplication
let prisma: PrismaClient
let authToken: string
let refreshToken: string
let testUserId: string

// Test database setup
const TEST_DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/job_express_benin_test'

beforeAll(async () => {
  // Create test module
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile()

  app = moduleFixture.createNestApplication()

  // Get config service
  const configService = moduleFixture.get(ConfigService)

  // Apply same middleware as main.ts
  const cookieParser = require('cookie-parser')
  app.use(cookieParser(configService.get('COOKIE_SECRET') || 'test-secret'))

  await app.init()

  // Initialize Prisma client for test database
  prisma = new PrismaClient({
    datasources: {
      db: {
        url: TEST_DATABASE_URL,
      },
    },
  })

  // Clean test database
  await cleanDatabase()

  // Create test user
  await createTestUser()
})

afterAll(async () => {
  await cleanDatabase()
  await prisma.$disconnect()
  await app.close()
})

async function cleanDatabase(): Promise<void> {
  // Delete in order of dependencies
  await prisma.refreshToken.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.oTP.deleteMany({ where: { phone: { startsWith: '+22999' } } })
  await prisma.kYCDocument.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.message.deleteMany({ where: { conversation: { participantsRel: { some: { email: { startsWith: 'test-' } } } } } })
  await prisma.conversation.deleteMany({ where: { participantsRel: { some: { email: { startsWith: 'test-' } } } } })
  await prisma.rating.deleteMany({ where: { OR: [{ fromUser: { email: { startsWith: 'test-' } } }, { toUser: { email: { startsWith: 'test-' } } }] } })
  await prisma.application.deleteMany({ where: { worker: { email: { startsWith: 'test-' } } } })
  await prisma.job.deleteMany({ where: { client: { email: { startsWith: 'test-' } } } })
  await prisma.candidateProfile.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.employerProfile.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.workerProfile.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.clientProfile.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.savedJob.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.notification.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.transaction.deleteMany({ where: { user: { email: { startsWith: 'test-' } } } })
  await prisma.adminAuditLog.deleteMany({ where: { adminId: { startsWith: 'test-' } } })
  await prisma.systemConfig.deleteMany({ where: { key: { startsWith: 'test-' } } })
  await prisma.user.deleteMany({ where: { email: { startsWith: 'test-' } } })
}

async function createTestUser(): Promise<void> {
  const bcrypt = require('bcrypt')
  const hashedPassword = await bcrypt.hash('TestPassword123!', 12)

  const user = await prisma.user.create({
    data: {
      email: 'test-user@example.com',
      password: hashedPassword,
      firstName: 'Test',
      lastName: 'User',
      phone: '+22999123456',
      role: 'CANDIDATE',
      status: 'ACTIVE',
      isVerified: true,
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      verificationLevel: 'PHONE_VERIFIED',
    },
  })

  testUserId = user.id

  // Login to get tokens
  const loginResponse = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({
      email: 'test-user@example.com',
      password: 'TestPassword123!',
    })

  authToken = loginResponse.body.data.accessToken
  refreshToken = loginResponse.body.data.refreshToken
}

export function getApp(): INestApplication {
  return app
}

export function getPrisma(): PrismaClient {
  return prisma
}

export function getAuthToken(): string {
  return authToken
}

export function getRefreshToken(): string {
  return refreshToken
}

export function getTestUserId(): string {
  return testUserId
}

export async function loginAsTestUser(): Promise<{ accessToken: string; refreshToken: string }> {
  const response = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({
      email: 'test-user@example.com',
      password: 'TestPassword123!',
    })

  return {
    accessToken: response.body.data.accessToken,
    refreshToken: response.body.data.refreshToken,
  }
}

export async function createTestEmployer(): Promise<{ userId: string; accessToken: string }> {
  const bcrypt = require('bcrypt')
  const hashedPassword = await bcrypt.hash('EmployerPass123!', 12)

  const user = await prisma.user.create({
    data: {
      email: 'test-employer@example.com',
      password: hashedPassword,
      firstName: 'Test',
      lastName: 'Employer',
      phone: '+22999654321',
      role: 'EMPLOYER',
      status: 'ACTIVE',
      isVerified: true,
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      verificationLevel: 'PHONE_VERIFIED',
    },
  })

  await prisma.employerProfile.create({
    data: {
      userId: user.id,
      companyName: 'Test Company',
      industry: 'Technology',
      address: 'Cotonou, Benin',
      city: 'Cotonou',
    },
  })

  const loginResponse = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({
      email: 'test-employer@example.com',
      password: 'EmployerPass123!',
    })

  return {
    userId: user.id,
    accessToken: loginResponse.body.data.accessToken,
  }
}

export async function createTestJob(employerToken: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/jobs')
    .set('Authorization', `Bearer ${employerToken}`)
    .send({
      title: 'Test Job',
      description: 'This is a test job description with enough characters to pass validation.',
      category: 'DEVELOPMENT',
      budget: 50000,
      budgetType: 'FIXED',
      city: 'Cotonou',
      latitude: 6.3703,
      longitude: 2.3912,
      address: 'Cotonou, Benin',
    })

  return response.body.data.id
}

export { request }