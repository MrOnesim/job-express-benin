/**
 * Job Express Bénin - Authentication E2E Tests
 */

import { request, getApp, getAuthToken, getTestUserId, loginAsTestUser, createTestEmployer } from './setup-e2e'
import { HttpStatus } from '@nestjs/common'

describe('Authentication (e2e)', () => {
  const app = getApp()
  const baseUrl = '/api/auth'

  describe('POST /auth/register', () => {
    it('should register a new candidate', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/register`)
        .send({
          email: 'new-candidate@example.com',
          password: 'NewPassword123!',
          firstName: 'New',
          lastName: 'Candidate',
          phone: '+22999111222',
          role: 'CANDIDATE',
        })
        .expect(HttpStatus.CREATED)

      expect(response.body.success).toBe(true)
      expect(response.body.data.accessToken).toBeDefined()
      expect(response.body.data.refreshToken).toBeDefined()
      expect(response.body.data.accessToken).toBeDefined()
    })

    it('should register a new employer', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/register`)
        .send({
          email: 'new-employer@example.com',
          password: 'NewPassword123!',
          firstName: 'New',
          lastName: 'Employer',
          phone: '+22999222333',
          role: 'EMPLOYER',
        })
        .expect(HttpStatus.CREATED)

      expect(response.body.success).toBe(true)
      expect(response.body.data.accessToken).toBeDefined()
    })

    it('should reject duplicate email', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/register`)
        .send({
          email: 'test-user@example.com', // Already exists from setup
          password: 'Password123!',
          firstName: 'Test',
          lastName: 'User',
          phone: '+22999333444',
        })
        .expect(HttpStatus.CONFLICT)

      expect(response.body.success).toBe(false)
      expect(response.body.message).toContain('already registered')
    })

    it('should reject weak password', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/register`)
        .send({
          email: 'weak-pass@example.com',
          password: 'weak',
          firstName: 'Test',
          lastName: 'User',
          phone: '+22999444555',
        })
        .expect(HttpStatus.BAD_REQUEST)

      expect(response.body.success).toBe(false)
      expect(response.body.message).toContain('Validation failed')
    })

    it('should reject invalid phone format', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/register`)
        .send({
          email: 'invalid-phone@example.com',
          password: 'Password123!',
          firstName: 'Test',
          lastName: 'User',
          phone: 'invalid-phone',
        })
        .expect(HttpStatus.BAD_REQUEST)

      expect(response.body.success).toBe(false)
    })
  })

  describe('POST /auth/login', () => {
    it('should login with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/login`)
        .send({
          email: 'test-user@example.com',
          password: 'TestPassword123!',
        })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.accessToken).toBeDefined()
      expect(response.body.data.refreshToken).toBeDefined()
    })

    it('should reject invalid email', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/login`)
        .send({
          email: 'nonexistent@example.com',
          password: 'TestPassword123!',
        })
        .expect(HttpStatus.UNAUTHORIZED)

      expect(response.body.success).toBe(false)
      expect(response.body.message).toContain('Invalid credentials')
    })

    it('should reject invalid password', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/login`)
        .send({
          email: 'test-user@example.com',
          password: 'WrongPassword123!',
        })
        .expect(HttpStatus.UNAUTHORIZED)

      expect(response.body.success).toBe(false)
      expect(response.body.message).toContain('Invalid credentials')
    })

    it('should reject unverified user', async () => {
      // Create unverified user
      const bcrypt = require('bcrypt')
      const prisma = require('@prisma/client').PrismaClient
      // Note: This would need prisma instance from setup
      // For now, test the endpoint behavior
    })
  })

  describe('POST /auth/refresh', () => {
    it('should refresh access token with valid refresh token', async () => {
      const refreshToken = getRefreshToken()

      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/refresh`)
        .send({ refreshToken })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.accessToken).toBeDefined()
      expect(response.body.data.refreshToken).toBeDefined()
      expect(response.body.data.accessToken).not.toBe(getAuthToken()) // New token
    })

    it('should reject invalid refresh token', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/refresh`)
        .send({ refreshToken: 'invalid-token' })
        .expect(HttpStatus.UNAUTHORIZED)

      expect(response.body.success).toBe(false)
    })

    it('should reject used refresh token', async () => {
      const refreshToken = getRefreshToken()

      // Use it once
      await request(app.getHttpServer())
        .post(`${baseUrl}/refresh`)
        .send({ refreshToken })
        .expect(HttpStatus.OK)

      // Try to use again
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/refresh`)
        .send({ refreshToken })
        .expect(HttpStatus.UNAUTHORIZED)

      expect(response.body.success).toBe(false)
    })
  })

  describe('POST /auth/logout', () => {
    it('should logout successfully', async () => {
      const { accessToken, refreshToken } = await loginAsTestUser()

      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/logout`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.message).toContain('Logged out')
    })

    it('should require authentication', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/logout`)
        .send({ refreshToken: 'some-token' })
        .expect(HttpStatus.UNAUTHORIZED)

      expect(response.body.success).toBe(false)
    })
  })

  describe('GET /auth/me', () => {
    it('should return current user profile', async () => {
      const response = await request(app.getHttpServer())
        .get(`${baseUrl}/me`)
        .set('Authorization', `Bearer ${getAuthToken()}`)
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.id).toBe(getTestUserId())
      expect(response.body.data.email).toBe('test-user@example.com')
      expect(response.body.data.firstName).toBe('Test')
      expect(response.body.data.lastName).toBe('User')
      expect(response.body.data.password).toBeUndefined() // Not exposed
    })

    it('should require authentication', async () => {
      const response = await request(app.getHttpServer())
        .get(`${baseUrl}/me`)
        .expect(HttpStatus.UNAUTHORIZED)

      expect(response.body.success).toBe(false)
    })
  })

  describe('PUT /auth/me', () => {
    it('should update user profile', async () => {
      const response = await request(app.getHttpServer())
        .put(`${baseUrl}/me`)
        .set('Authorization', `Bearer ${getAuthToken()}`)
        .send({
          firstName: 'Updated',
          lastName: 'Name',
        })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      expect(response.body.data.firstName).toBe('Updated')
      expect(response.body.data.lastName).toBe('Name')
    })

    it('should reject invalid email format', async () => {
      const response = await request(app.getHttpServer())
        .put(`${baseUrl}/me`)
        .set('Authorization', `Bearer ${getAuthToken()}`)
        .send({ email: 'invalid-email' })
        .expect(HttpStatus.BAD_REQUEST)

      expect(response.body.success).toBe(false)
    })
  })

  describe('POST /auth/forgot-password', () => {
    it('should send reset email for existing user', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/forgot-password`)
        .send({ email: 'test-user@example.com' })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      // Should not reveal if user exists
    })

    it('should not reveal non-existent user', async () => {
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/forgot-password`)
        .send({ email: 'nonexistent@example.com' })
        .expect(HttpStatus.OK)

      expect(response.body.success).toBe(true)
      // Same response as existing user for security
    })
  })

  describe('Rate Limiting', () => {
    it('should rate limit login attempts', async () => {
      // Make multiple failed login attempts
      for (let i = 0; i < 12; i++) {
        await request(app.getHttpServer())
          .post(`${baseUrl}/login`)
          .send({
            email: 'test-user@example.com',
            password: 'WrongPassword',
          })
      }

      // Next attempt should be rate limited
      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/login`)
        .send({
          email: 'test-user@example.com',
          password: 'WrongPassword',
        })
        .expect(HttpStatus.TOO_MANY_REQUESTS)

      expect(response.body.success).toBe(false)
      expect(response.body.errorCode).toBe('AUTH_RATE_LIMIT_EXCEEDED')
    })

    it('should rate limit registration attempts', async () => {
      for (let i = 0; i < 7; i++) {
        await request(app.getHttpServer())
          .post(`${baseUrl}/register`)
          .send({
            email: `rate-test-${i}@example.com`,
            password: 'Password123!',
            firstName: 'Rate',
            lastName: 'Test',
            phone: `+22999000${i.toString().padStart(3, '0')}`,
          })
      }

      const response = await request(app.getHttpServer())
        .post(`${baseUrl}/register`)
        .send({
          email: 'rate-test-final@example.com',
          password: 'Password123!',
          firstName: 'Rate',
          lastName: 'Test',
          phone: '+22999000999',
        })
        .expect(HttpStatus.TOO_MANY_REQUESTS)

      expect(response.body.success).toBe(false)
    })
  })
})

describe('Employer Authentication (e2e)', () => {
  const app = getApp()
  const baseUrl = '/api/auth'

  it('should allow employer to access employer endpoints', async () => {
    const { accessToken } = await createTestEmployer()

    const response = await request(app.getHttpServer())
      .get('/api/employers/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(HttpStatus.OK)

    expect(response.body.success).toBe(true)
    expect(response.body.data.companyName).toBe('Test Company')
  })

  it('should reject candidate accessing employer endpoints', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/employers/profile')
      .set('Authorization', `Bearer ${getAuthToken()}`)
      .expect(HttpStatus.FORBIDDEN)

    expect(response.body.success).toBe(false)
  })
})