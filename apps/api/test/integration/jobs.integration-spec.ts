/**
 * Job Express Bénin - Integration Tests with Testcontainers
 * Tests database operations and service integration
 */

import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'
import { TestcontainersModule, TestcontainersService } from '@testcontainers/testcontainers'
import { PostgreSqlContainer } from '@testcontainers/postgresql'

import { AppModule } from '../../src/app.module'
import { JobsService } from '../../src/jobs/jobs.service'
import { JobCategory, JobStatus, BudgetType } from '@prisma/client'

describe('Jobs Integration Tests (Testcontainers)', () => {
  let app: INestApplication
  let prisma: PrismaClient
  let jobsService: JobsService
  let postgresContainer: PostgreSqlContainer
  let testcontainersService: TestcontainersService

  // Test data
  const testEmployer = {
    email: 'integration-employer@test.com',
    password: 'TestPass123!',
    firstName: 'Integration',
    lastName: 'Employer',
    role: 'EMPLOYER' as const,
  }

  const testCandidate = {
    email: 'integration-candidate@test.com',
    password: 'TestPass123!',
    firstName: 'Integration',
    lastName: 'Candidate',
    role: 'CANDIDATE' as const,
  }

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

    // Initialize Testcontainers module
    const testcontainersModule: TestingModule = await Test.createTestingModule({
      imports: [TestcontainersModule],
    }).compile()

    testcontainersService = testcontainersModule.get(TestcontainersService)

    // Create NestJS app with test database
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleFixture.createNestApplication()
    await app.init()

    prisma = moduleFixture.get(PrismaClient)
    jobsService = moduleFixture.get(JobsService)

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
    await prisma.application.deleteMany()
    await prisma.job.deleteMany()
    await prisma.user.deleteMany()
  })

  describe('Job CRUD Operations', () => {
    let employerId: string
    let candidateId: string

    beforeEach(async () => {
      // Create test users
      const employer = await prisma.user.create({
        data: testEmployer,
      })
      employerId = employer.id

      const candidate = await prisma.user.create({
        data: testCandidate,
      })
      candidateId = candidate.id
    })

    it('should create a job with all required fields', async () => {
      const jobData = {
        title: 'Senior Node.js Developer',
        description: 'We are looking for a senior Node.js developer with 5+ years of experience.',
        category: JobCategory.DEVELOPMENT,
        budget: 100000,
        budgetType: BudgetType.FIXED,
        city: 'Cotonou',
        latitude: 6.3703,
        longitude: 2.3912,
        address: 'Cotonou, Benin',
        requiredSkills: ['Node.js', 'TypeScript', 'PostgreSQL'],
        employerId,
      }

      const job = await jobsService.create(jobData)

      expect(job).toBeDefined()
      expect(job.id).toBeDefined()
      expect(job.title).toBe(jobData.title)
      expect(job.status).toBe(JobStatus.DRAFT)
      expect(job.employerId).toBe(employerId)
      expect(job.requiredSkills).toEqual(jobData.requiredSkills)
    })

    it('should find job by ID', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Test Job',
          description: 'Test description',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.HOURLY,
          city: 'Porto-Novo',
          latitude: 6.4969,
          longitude: 2.6283,
          address: 'Porto-Novo, Benin',
          requiredSkills: ['React'],
          employerId,
        },
      })

      const found = await jobsService.findById(job.id)

      expect(found).toBeDefined()
      expect(found!.id).toBe(job.id)
      expect(found!.title).toBe('Test Job')
    })

    it('should return null for non-existent job', async () => {
      const found = await jobsService.findById('non-existent-id')
      expect(found).toBeNull()
    })

    it('should update job', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Original Title',
          description: 'Original description',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
        },
      })

      const updated = await jobsService.update(job.id, employerId, {
        title: 'Updated Title',
        budget: 75000,
      })

      expect(updated.title).toBe('Updated Title')
      expect(updated.budget).toBe(75000)
      expect(updated.description).toBe('Original description') // Unchanged
    })

    it('should not allow updating job by non-owner', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Test Job',
          description: 'Test description',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
        },
      })

      await expect(
        jobsService.update(job.id, candidateId, { title: 'Hacked Title' })
      ).rejects.toThrow('Not authorized')
    })

    it('should delete job', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Job to Delete',
          description: 'Will be deleted',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
        },
      })

      await jobsService.delete(job.id, employerId)

      const found = await jobsService.findById(job.id)
      expect(found).toBeNull()
    })

    it('should list jobs with pagination', async () => {
      // Create multiple jobs
      for (let i = 0; i < 15; i++) {
        await prisma.job.create({
          data: {
            title: `Job ${i}`,
            description: `Description ${i}`,
            category: JobCategory.DEVELOPMENT,
            budget: 50000 + i * 1000,
            budgetType: BudgetType.FIXED,
            city: 'Cotonou',
            latitude: 6.3703,
            longitude: 2.3912,
            address: 'Cotonou, Benin',
            requiredSkills: ['JavaScript'],
            employerId,
            status: JobStatus.PUBLISHED,
          },
        })
      }

      const result = await jobsService.findAll({ page: 1, limit: 10 })

      expect(result.data).toHaveLength(10)
      expect(result.meta.total).toBe(15)
      expect(result.meta.page).toBe(1)
      expect(result.meta.limit).toBe(10)
      expect(result.meta.totalPages).toBe(2)
    })

    it('should filter jobs by category', async () => {
      await prisma.job.createMany({
        data: [
          {
            title: 'Dev Job',
            description: 'Dev',
            category: JobCategory.DEVELOPMENT,
            budget: 50000,
            budgetType: BudgetType.FIXED,
            city: 'Cotonou',
            latitude: 6.3703,
            longitude: 2.3912,
            address: 'Cotonou, Benin',
            requiredSkills: ['JavaScript'],
            employerId,
            status: JobStatus.PUBLISHED,
          },
          {
            title: 'Design Job',
            description: 'Design',
            category: JobCategory.DESIGN,
            budget: 50000,
            budgetType: BudgetType.FIXED,
            city: 'Cotonou',
            latitude: 6.3703,
            longitude: 2.3912,
            address: 'Cotonou, Benin',
            requiredSkills: ['Figma'],
            employerId,
            status: JobStatus.PUBLISHED,
          },
        ],
      })

      const devJobs = await jobsService.findAll({ category: JobCategory.DEVELOPMENT })
      const designJobs = await jobsService.findAll({ category: JobCategory.DESIGN })

      expect(devJobs.data).toHaveLength(1)
      expect(devJobs.data[0].category).toBe(JobCategory.DEVELOPMENT)
      expect(designJobs.data).toHaveLength(1)
      expect(designJobs.data[0].category).toBe(JobCategory.DESIGN)
    })

    it('should filter jobs by city', async () => {
      await prisma.job.createMany({
        data: [
          {
            title: 'Cotonou Job',
            description: 'In Cotonou',
            category: JobCategory.DEVELOPMENT,
            budget: 50000,
            budgetType: BudgetType.FIXED,
            city: 'Cotonou',
            latitude: 6.3703,
            longitude: 2.3912,
            address: 'Cotonou, Benin',
            requiredSkills: ['JavaScript'],
            employerId,
            status: JobStatus.PUBLISHED,
          },
          {
            title: 'Porto-Novo Job',
            description: 'In Porto-Novo',
            category: JobCategory.DEVELOPMENT,
            budget: 50000,
            budgetType: BudgetType.FIXED,
            city: 'Porto-Novo',
            latitude: 6.4969,
            longitude: 2.6283,
            address: 'Porto-Novo, Benin',
            requiredSkills: ['JavaScript'],
            employerId,
            status: JobStatus.PUBLISHED,
          },
        ],
      })

      const cotonouJobs = await jobsService.findAll({ city: 'Cotonou' })
      const portonovoJobs = await jobsService.findAll({ city: 'Porto-Novo' })

      expect(cotonouJobs.data).toHaveLength(1)
      expect(cotonouJobs.data[0].city).toBe('Cotonou')
      expect(portonovoJobs.data).toHaveLength(1)
      expect(portonovoJobs.data[0].city).toBe('Porto-Novo')
    })
  })

  describe('Job Publishing Flow', () => {
    let employerId: string

    beforeEach(async () => {
      const employer = await prisma.user.create({ data: testEmployer })
      employerId = employer.id
    })

    it('should publish a draft job', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Draft Job',
          description: 'Draft description',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
          status: JobStatus.DRAFT,
        },
      })

      const published = await jobsService.publish(job.id, employerId)

      expect(published.status).toBe(JobStatus.PUBLISHED)
      expect(published.publishedAt).toBeDefined()
    })

    it('should not publish already published job', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Published Job',
          description: 'Already published',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
          status: JobStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      })

      await expect(jobsService.publish(job.id, employerId)).rejects.toThrow()
    })

    it('should pause a published job', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Published Job',
          description: 'Published',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
          status: JobStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      })

      const paused = await jobsService.pause(job.id, employerId)

      expect(paused.status).toBe(JobStatus.PAUSED)
    })

    it('should not pause a draft job', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Draft Job',
          description: 'Draft',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
          status: JobStatus.DRAFT,
        },
      })

      await expect(jobsService.pause(job.id, employerId)).rejects.toThrow()
    })
  })

  describe('Job Applications', () => {
    let employerId: string
    let candidateId: string
    let jobId: string

    beforeEach(async () => {
      const employer = await prisma.user.create({ data: testEmployer })
      employerId = employer.id

      const candidate = await prisma.user.create({ data: testCandidate })
      candidateId = candidate.id

      const job = await prisma.job.create({
        data: {
          title: 'Test Job',
          description: 'Test description',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
          status: JobStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      })
      jobId = job.id
    })

    it('should create application', async () => {
      const application = await prisma.application.create({
        data: {
          jobId,
          candidateId,
          coverLetter: 'I am very interested in this position.',
          proposedBudget: 50000,
          proposedDuration: 30,
        },
      })

      expect(application).toBeDefined()
      expect(application.id).toBeDefined()
      expect(application.status).toBe('PENDING')
      expect(application.jobId).toBe(jobId)
      expect(application.candidateId).toBe(candidateId)
    })

    it('should prevent duplicate applications', async () => {
      await prisma.application.create({
        data: {
          jobId,
          candidateId,
          coverLetter: 'First application',
        },
      })

      await expect(
        prisma.application.create({
          data: {
            jobId,
            candidateId,
            coverLetter: 'Second application',
          },
        })
      ).rejects.toThrow()
    })

    it('should update application status', async () => {
      const application = await prisma.application.create({
        data: {
          jobId,
          candidateId,
          coverLetter: 'Test application',
        },
      })

      const updated = await prisma.application.update({
        where: { id: application.id },
        data: { status: 'ACCEPTED' },
      })

      expect(updated.status).toBe('ACCEPTED')
    })

    it('should list applications for a job', async () => {
      // Create multiple candidates and applications
      for (let i = 0; i < 5; i++) {
        const candidate = await prisma.user.create({
          data: {
            email: `candidate${i}@test.com`,
            password: 'TestPass123!',
            firstName: `Candidate${i}`,
            lastName: 'Test',
            role: 'CANDIDATE',
          },
        })

        await prisma.application.create({
          data: {
            jobId,
            candidateId: candidate.id,
            coverLetter: `Application ${i}`,
          },
        })
      }

      const applications = await prisma.application.findMany({
        where: { jobId },
        include: { candidate: true },
      })

      expect(applications).toHaveLength(5)
    })

    it('should list applications for a candidate', async () => {
      // Create multiple jobs and applications
      for (let i = 0; i < 3; i++) {
        const job = await prisma.job.create({
          data: {
            title: `Job ${i}`,
            description: `Description ${i}`,
            category: JobCategory.DEVELOPMENT,
            budget: 50000,
            budgetType: BudgetType.FIXED,
            city: 'Cotonou',
            latitude: 6.3703,
            longitude: 2.3912,
            address: 'Cotonou, Benin',
            requiredSkills: ['JavaScript'],
            employerId,
            status: JobStatus.PUBLISHED,
            publishedAt: new Date(),
          },
        })

        await prisma.application.create({
          data: {
            jobId: job.id,
            candidateId,
            coverLetter: `Application for job ${i}`,
          },
        })
      }

      const applications = await prisma.application.findMany({
        where: { candidateId },
        include: { job: true },
      })

      expect(applications).toHaveLength(3)
    })
  })

  describe('Database Constraints', () => {
    let employerId: string

    beforeEach(async () => {
      const employer = await prisma.user.create({ data: testEmployer })
      employerId = employer.id
    })

    it('should enforce required fields on job creation', async () => {
      await expect(
        prisma.job.create({
          data: {
            // Missing required fields
            title: 'Incomplete Job',
            employerId,
          },
        })
      ).rejects.toThrow()
    })

    it('should enforce unique email constraint', async () => {
      await prisma.user.create({ data: testEmployer })

      await expect(
        prisma.user.create({ data: testEmployer })
      ).rejects.toThrow()
    })

    it('should cascade delete applications when job is deleted', async () => {
      const job = await prisma.job.create({
        data: {
          title: 'Job with Applications',
          description: 'Description',
          category: JobCategory.DEVELOPMENT,
          budget: 50000,
          budgetType: BudgetType.FIXED,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          requiredSkills: ['JavaScript'],
          employerId,
          status: JobStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      })

      const candidate = await prisma.user.create({
        data: {
          email: 'candidate@test.com',
          password: 'TestPass123!',
          firstName: 'Candidate',
          lastName: 'Test',
          role: 'CANDIDATE',
        },
      })

      await prisma.application.create({
        data: {
          jobId: job.id,
          candidateId: candidate.id,
          coverLetter: 'Test application',
        },
      })

      // Delete job
      await prisma.job.delete({ where: { id: job.id } })

      // Applications should be cascade deleted
      const applications = await prisma.application.findMany({
        where: { jobId: job.id },
      })
      expect(applications).toHaveLength(0)
    })
  })

  describe('Transaction Rollback', () => {
    let employerId: string

    beforeEach(async () => {
      const employer = await prisma.user.create({ data: testEmployer })
      employerId = employer.id
    })

    it('should rollback on failed transaction', async () => {
      const initialCount = await prisma.job.count()

      try {
        await prisma.$transaction(async (tx) => {
          await tx.job.create({
            data: {
              title: 'Job 1',
              description: 'Description 1',
              category: JobCategory.DEVELOPMENT,
              budget: 50000,
              budgetType: BudgetType.FIXED,
              city: 'Cotonou',
              latitude: 6.3703,
              longitude: 2.3912,
              address: 'Cotonou, Benin',
              requiredSkills: ['JavaScript'],
              employerId,
              status: JobStatus.PUBLISHED,
              publishedAt: new Date(),
            },
          })

          // This will fail - invalid category
          await tx.job.create({
            data: {
              title: 'Job 2',
              description: 'Description 2',
              category: 'INVALID_CATEGORY' as any,
              budget: 50000,
              budgetType: BudgetType.FIXED,
              city: 'Cotonou',
              latitude: 6.3703,
              longitude: 2.3912,
              address: 'Cotonou, Benin',
              requiredSkills: ['JavaScript'],
              employerId,
              status: JobStatus.PUBLISHED,
              publishedAt: new Date(),
            },
          })
        })
      } catch (error) {
        // Expected to fail
      }

      const finalCount = await prisma.job.count()
      expect(finalCount).toBe(initialCount) // No jobs created due to rollback
    })
  })
})