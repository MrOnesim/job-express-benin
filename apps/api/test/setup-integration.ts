/**
 * Job Express Bénin - Integration Test Setup
 * Configures Testcontainers for database integration tests
 */

import { TestcontainersModule, TestcontainersService } from '@testcontainers/testcontainers'
import { PostgreSqlContainer } from '@testcontainers/postgresql'
import { TestingModule, Test } from '@nestjs/testing'

// Global test containers
let postgresContainer: PostgreSqlContainer
let testcontainersModule: TestingModule
let testcontainersService: TestcontainersService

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
  process.env.JWT_SECRET = 'test-jwt-secret-for-integration-tests'
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-for-integration-tests'
  process.env.BETTER_AUTH_SECRET = 'test-auth-secret'
  process.env.BETTER_AUTH_URL = 'http://localhost:3000'

  // Initialize Testcontainers module
  testcontainersModule = await Test.createTestingModule({
    imports: [TestcontainersModule],
  }).compile()

  testcontainersService = testcontainersModule.get(TestcontainersService)

  // Run Prisma migrations
  const { PrismaClient } = await import('@prisma/client')
  const prisma = new PrismaClient()
  await prisma.$executeRaw`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`
  await prisma.$disconnect()
}, 120000)

afterAll(async () => {
  await testcontainersModule.close()
  await postgresContainer.stop()
}, 30000)

// Export for use in tests
export { postgresContainer, testcontainersService }