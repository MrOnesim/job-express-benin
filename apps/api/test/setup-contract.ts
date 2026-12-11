/**
 * Job Express Bénin - Contract Test Setup
 * Configures test environment for payment webhook contract tests
 */

import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'
import { PostgreSqlContainer } from '@testcontainers/postgresql'
import { AppModule } from '../src/app.module'

// Global test app and database
let app: INestApplication
let prisma: PrismaClient
let postgresContainer: PostgreSqlContainer

beforeAll(async () => {
  // Start PostgreSQL container
  postgresContainer = new PostgreSqlContainer('postgres:15-alpine')
    .withDatabase('job_express_benin_test')
    .withUsername('postgres')
    .withPassword('postgres')
    .withExposedPorts(5432)

  await postgresContainer.start()

  // Set environment variables
  process.env.DATABASE_URL = postgresContainer.getConnectionUri()
  process.env.JWT_SECRET = 'test-jwt-secret-for-contract-tests'
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-for-contract-tests'
  process.env.BETTER_AUTH_SECRET = 'test-auth-secret'
  process.env.BETTER_AUTH_URL = 'http://localhost:3000'
  process.env.FLUTTERWAVE_WEBHOOK_SECRET = 'test-flutterwave-secret'
  process.env.STRIPE_WEBHOOK_SECRET = 'test-stripe-secret'

  // Create NestJS app
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile()

  app = moduleFixture.createNestApplication()
  await app.init()

  prisma = moduleFixture.get(PrismaClient)

  // Run migrations
  await prisma.$executeRaw`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`
}, 120000)

afterAll(async () => {
  await app.close()
  await prisma.$disconnect()
  await postgresContainer.stop()
}, 30000)

// Export for use in tests
export { app, prisma, postgresContainer }