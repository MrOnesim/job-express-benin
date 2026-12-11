/**
 * Job Express Bénin - Jobs E2E Tests
 */

import { request, getApp, getAuthToken, getTestUserId, createTestEmployer, createTestJob } from './setup-e2e'
import { HttpStatus } from '@nestjs/common'

describe('Jobs (e2e)', () => {
  const app = getApp()
  const baseUrl = '/api/jobs'

  let employerToken: string
  let employerId: string

  beforeAll(async () => {
    const employer = await createTestEmployer()
    employerToken = employer.accessToken
    employerId = employer.userId
  })

  describe('POST /jobs', () => {
    it('should create a job as employer', async () => {
      const response = await request(app.getHttpServer())
        .post(baseUrl)
        .set('Authorization', `Bearer ${employerToken}`)
        .send({
          title: 'Senior Developer',
          description: 'We are looking for a senior developer with experience in Node.js and TypeScript. The ideal candidate will have 5+ years of experience.',
          category: 'DEVELOPMENT',
          subcategory: 'Backend',
          budget: 100000,
          budgetType: 'FIXED',
          estimatedDuration: 30,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
          isUrgent: false,
          requiredSkills: ['Node.js', 'TypeScript', 'PostgreSQL'],
        })
        .expect(HttpStatus.CREATED)

      expect(response.body.success).toBe(true)
      expect(response.body.data.id).toBeDefined()
      expect(response.body.data.title).toBe('Senior Developer')
      expect(response.body.data.clientId).toBe(employerId)
      expect(response.body.data.status).toBe('DRAFT')
    })

    it('should reject job creation by candidate', async () => {
      const response = await request(app.getHttpServer())
        .post(baseUrl)
        .set('Authorization', `Bearer ${getAuthToken()}`)
        .send({
          title: 'Test Job',
          description: 'Test description with enough characters.',
          category: 'DEVELOPMENT',
          budget: 50000,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
        })
        .expect(HttpStatus.FORBIDDEN)

      expect(response.body.success).toBe(false)
    })

    it('should validate required fields', async () => {
      const response = await request(app.getHttpServer())
        .post(baseUrl)
        .set('Authorization', `Bearer ${employerToken}`)
        .send({
          title: 'Short', // Too short
          description: 'Short', // Too short
          category: 'INVALID_CATEGORY',
          budget: -100, // Negative
          city: '',
        })
        .expect(HttpStatus.BAD_REQUEST)

      expect(response.body.success).toBe(false)
      expect(response.body.message).toContain('Validation failed')
    })

    it('should enforce budget minimum', async () => {
      const response = await request(app.getHttpServer())
        .post(baseUrl)
        .set('Authorization', `Bearer ${employerToken}`)
        .send({
          title: 'Valid Title',
          description: 'Valid description with enough characters for validation.',
          category: 'DEVELOPMENT',
          budget: 100, // Below minimum 500
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
        })
        .expect(HttpStatus.BAD_REQUEST)

      expect(response.body.success).toBe(false)
    })
  })

  describe('GET /jobs', () => {
    let jobId: string

    beforeAll(async () => {
      jobId = await createTestJob(employerToken)
      // Publish the job
      await request(app.getHttpServer())
        .post(`${baseUrl}/${jobId}/publish`)
        .set('Authorization', `Bearer ${employerToken}`)
    })

    it('should list published jobs', async () => {
      const response = await request(app.getHttpServer())
        .get(baseUrl)
        .query({ page: 1, limit: 10 })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toBeInstanceOf(Array)
      expect(response.body.meta).toBeDefined()
      expect(response.body.meta.total).toBeGreaterThanOrEqual(1)
    })

    it('should filter jobs by category', async () => {
      const response = await request(app.getHttpServer())
        .get(baseUrl)
        .query({ category: 'DEVELOPMENT', page: 1, limit: 10 })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      response.body.data.forEach((job: any) => {
        expect(job.category).toBe('DEVELOPMENT')
      })
    })

    it('should filter jobs by city', async () => {
      const response = await request(app.getHttpServer())
        .get(baseUrl)
        .query({ city: 'Cotonou', page: 1, limit: 10 })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      response.body.data.forEach((job: any) => {
        expect(job.city).toBe('Cotonou')
      })
    })

    it('should filter jobs by budget range', async () => {
      const response = await request(app.getHttpServer())
        .get(baseUrl)
        .query({ minBudget: 10000, maxBudget: 200000, page: 1, limit: 10 })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      response.body.data.forEach((job: any) => {
        expect(job.budget).toBeGreaterThanOrEqual(10000)
        expect(job.budget).toBeLessThanOrEqual(200000)
      })
    })

    it('should search jobs by keyword', async () => {
      const response = await request(app.getHttpServer())
        .get(baseUrl)
        .query({ search: 'Developer', page: 1, limit: 10 })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
    })

    it('should sort jobs by budget', async () => {
      const response = await request(app.getHttpServer())
        .get(baseUrl)
        .query({ sortBy: 'budget', sortOrder: 'desc', page: 1, limit: 10 })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      // Verify sorting
      for (let i = 1; i < response.body.data.length; i++) {
        expect(response.body.data[i].budget).toBeLessThanOrEqual(response.body.data[i - 1].budget)
      }
    })

    it('should paginate results', async () => {
      const response = await request(app.getHttpServer())
        .get(baseUrl)
        .query({ page: 1, limit: 5 })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.length).toBeLessThanOrEqual(5)
      expect(response.body.meta.page).toBe(1)
      expect(response.body.meta.limit).toBe(5)
    })
  })

  describe('GET /jobs/:id', () => {
    let jobId: string

    beforeAll(async () => {
      jobId = await createTestJob(employerToken)
    })

    it('should get job details', async () => {
      const response = await request(app.getHttpServer())
        .get(`${baseUrl}/${jobId}`)
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.id).toBe(jobId)
      expect(response.body.data.title).toBe('Test Job')
    })

    it('should return 404 for non-existent job', async () => {
      const response = await request(app.getHttpServer())
        .get(`${baseUrl}/non-existent-id`)
        .expect(HttpStatus.NOT_FOUND)

      expect(response.body.success).toBe(false)
    })
  })

  describe('PUT /jobs/:id', () => {
    let jobId: string

    beforeAll(async () => {
      jobId = await createTestJob(employerToken)
    })

    it('should update job as owner', async () => {
      const response = await request(app.getHttpServer())
        .put(`${baseUrl}/${jobId}`)
        .set('Authorization', `Bearer ${employerToken}`)
        .send({
          title: 'Updated Job Title',
          budget: 75000,
        })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.title).toBe('Updated Job Title')
      expect(response.body.data.budget).toBe(75000)
    })

    it('should reject update by non-owner', async () => {
      const response = await request(app.getHttpServer())
        .put(`${baseUrl}/${jobId}`)
        .set('Authorization', `Bearer ${getAuthToken()}`)
        .send({ title: 'Hacked Title' })
        .expect(HttpStatus.FORBIDDEN)

      expect(response.body.success).toBe(false)
    })

    it('should validate update data', async () => {
      const response = await request(app.getHttpServer())
        .put(`${baseUrl}/${jobId}`)
        .set('Authorization', `Bearer ${employerToken}`)
        .send({ budget: -5000 })
        .expect(HttpStatus.BAD_REQUEST)

      expect(response.body.success).toBe(false)
    })
  })

  describe('POST /jobs/:id/publish', () => {
    let jobId: string

    beforeAll(async () => {
      jobId = await createTestJob(employerToken)
    })

    it('should publish job as owner', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/${jobId}/publish`)
        .set('Authorization', `Bearer ${employerToken}`)
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.status).toBe('PUBLISHED')
      expect(response.body.data.publishedAt).toBeDefined()
    })

    it('should reject publish by non-owner', async () => {
      const anotherJobId = await createTestJob(employerToken)

      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/${anotherJobId}/publish`)
        .set('Authorization', `Bearer ${getAuthToken()}`)
        .expect(HttpStatus.FORBIDDEN)

      expect(response.body.success).toBe(false)
    })
  })

  describe('POST /jobs/:id/pause', () => {
    let jobId: string

    beforeAll(async () => {
      jobId = await createTestJob(employerToken)
      await request(app.getHttpServer())
        .post(`${baseUrl}/${jobId}/publish`)
        .set('Authorization', `Bearer ${employerToken}`)
    })

    it('should pause published job', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/${jobId}/pause`)
        .set('Authorization', `Bearer ${employerToken}`)
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.status).toBe('PAUSED')
    })
  })

  describe('GET /jobs/:id/applications', () => {
    let jobId: string

    beforeAll(async () => {
      jobId = await createTestJob(employerToken)
      await request(app.getHttpServer())
        .post(`${baseUrl}/${jobId}/publish`)
        .set('Authorization', `Bearer ${employerToken}`)
    })

    it('should list applications for job owner', async () => {
      const response = await request(app.getHttpServer())
        .get(`${baseUrl}/${jobId}/applications`)
        .set('Authorization', `Bearer ${employerToken}`)
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toBeInstanceOf(Array)
    })

    it('should reject access by non-owner', async () => {
      const response = await request(app.getHttpServer())
        .get(`${baseUrl}/${jobId}/applications`)
        .set('Authorization', `Bearer ${getAuthToken()}`)
        .expect(HttpStatus.FORBIDDEN)

      expect(response.body.success).toBe(false)
    })
  })

  describe('Rate Limiting', () => {
    it('should rate limit job creation', async () => {
      // Create multiple jobs rapidly
      for (let i = 0; i < 22; i++) {
        await request(app.getHttpServer())
          .post(baseUrl)
          .set('Authorization', `Bearer ${employerToken}`)
          .send({
            title: `Rate Test Job ${i}`,
            description: 'Test description with enough characters for validation purposes.',
            category: 'DEVELOPMENT',
            budget: 50000,
            city: 'Cotonou',
            latitude: 6.3703,
            longitude: 2.3912,
            address: 'Cotonou, Benin',
          })
      }

      const response = await request(app.getHttpServer())
        .post(baseUrl)
        .set('Authorization', `Bearer ${employerToken}`)
        .send({
          title: 'Rate Limited Job',
          description: 'Test description with enough characters for validation purposes.',
          category: 'DEVELOPMENT',
          budget: 50000,
          city: 'Cotonou',
          latitude: 6.3703,
          longitude: 2.3912,
          address: 'Cotonou, Benin',
        })
        .expect(HttpStatus.TOO_MANY_REQUESTS)

      expect(response.body.success).toBe(false)
      expect(response.body.errorCode).toBe('JOB_POSTING_RATE_LIMIT_EXCEEDED')
    })
  })
})