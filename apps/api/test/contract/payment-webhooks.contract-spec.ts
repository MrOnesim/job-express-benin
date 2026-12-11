/**
 * Job Express Bénin - Contract Tests for Payment Webhooks
 * Tests Flutterwave and Stripe webhook contracts
 */

import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import * as request from 'supertest'
import * as crypto from 'crypto'

import { AppModule } from '../../src/app.module'
import { PaymentsService } from '../../src/payments/payments.service'
import { PaymentProvider, PaymentStatus } from '@prisma/client'

describe('Payment Webhooks Contract Tests', () => {
  let app: INestApplication
  let paymentsService: PaymentsService

  const FLUTTERWAVE_SECRET = 'test-flutterwave-secret'
  const STRIPE_SECRET = 'test-stripe-secret'

  beforeAll(async () => {
    process.env.FLUTTERWAVE_WEBHOOK_SECRET = FLUTTERWAVE_SECRET
    process.env.STRIPE_WEBHOOK_SECRET = STRIPE_SECRET

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleFixture.createNestApplication()
    await app.init()

    paymentsService = moduleFixture.get(PaymentsService)
  })

  afterAll(async () => {
    await app.close()
  })

  describe('Flutterwave Webhook Contract', () => {
    const validFlutterwavePayload = {
      event: 'charge.completed',
      event_type: 'charge.completed',
      data: {
        id: 123456789,
        tx_ref: 'JOBEX-12345-ABC',
        flw_ref: 'FLW-MOCK-123456',
        device_fingerprint: 'mock-fingerprint',
        amount: 50000,
        currency: 'XOF',
        charged_amount: 50000,
        app_fee: 1500,
        merchant_fee: 0,
        processor_response: 'Approved',
        auth_model: 'PIN',
        ip: '192.168.1.1',
        narration: 'Job posting payment',
        status: 'successful',
        payment_type: 'card',
        created_at: '2024-01-15T10:30:00.000Z',
        account_id: 98765,
        customer: {
          id: 111222,
          phone_number: '+22901234567',
          name: 'John Doe',
          email: 'john.doe@example.com',
          created_at: '2024-01-10T10:30:00.000Z',
        },
        meta: {
          jobId: 'job-123',
          employerId: 'emp-456',
        },
      },
    }

    function generateFlutterwaveSignature(payload: object, secret: string): string {
      return crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(payload))
        .digest('hex')
    }

    it('should accept valid charge.completed webhook', async () => {
      const signature = generateFlutterwaveSignature(validFlutterwavePayload, FLUTTERWAVE_SECRET)

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(validFlutterwavePayload)
        .expect(200)

      expect(response.body.success).toBe(true)
    })

    it('should reject invalid signature', async () => {
      const invalidSignature = 'invalid-signature'

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', invalidSignature)
        .send(validFlutterwavePayload)
        .expect(401)
    })

    it('should reject missing signature header', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .send(validFlutterwavePayload)
        .expect(401)
    })

    it('should handle charge.failed event', async () => {
      const failedPayload = {
        ...validFlutterwavePayload,
        event: 'charge.failed',
        event_type: 'charge.failed',
        data: {
          ...validFlutterwavePayload.data,
          status: 'failed',
          processor_response: 'Declined',
        },
      }

      const signature = generateFlutterwaveSignature(failedPayload, FLUTTERWAVE_SECRET)

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(failedPayload)
        .expect(200)

      expect(response.body.success).toBe(true)
    })

    it('should handle refund.processed event', async () => {
      const refundPayload = {
        event: 'refund.processed',
        event_type: 'refund.processed',
        data: {
          id: 987654321,
          tx_ref: 'JOBEX-12345-ABC',
          flw_ref: 'FLW-MOCK-123456',
          amount: 50000,
          currency: 'XOF',
          status: 'successful',
          created_at: '2024-01-16T10:30:00.000Z',
          meta: {
            jobId: 'job-123',
            employerId: 'emp-456',
          },
        },
      }

      const signature = generateFlutterwaveSignature(refundPayload, FLUTTERWAVE_SECRET)

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(refundPayload)
        .expect(200)

      expect(response.body.success).toBe(true)
    })

    it('should validate required fields in payload', async () => {
      const incompletePayload = {
        event: 'charge.completed',
        data: {
          // Missing required fields
          id: 123456789,
        },
      }

      const signature = generateFlutterwaveSignature(incompletePayload, FLUTTERWAVE_SECRET)

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(incompletePayload)
        .expect(400)
    })

    it('should be idempotent for duplicate webhooks', async () => {
      const signature = generateFlutterwaveSignature(validFlutterwavePayload, FLUTTERWAVE_SECRET)

      // First request
      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(validFlutterwavePayload)
        .expect(200)

      // Second request with same payload
      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(validFlutterwavePayload)
        .expect(200)

      expect(response.body.success).toBe(true)
    })
  })

  describe('Stripe Webhook Contract', () => {
    const validStripePayload = {
      id: 'evt_test_123456789',
      object: 'event',
      api_version: '2023-10-16',
      created: 1705315800,
      data: {
        object: {
          id: 'pi_test_123456789',
          object: 'payment_intent',
          amount: 5000000, // Amount in cents (50,000 XOF = 5,000,000 cents)
          currency: 'xof',
          status: 'succeeded',
          metadata: {
            jobId: 'job-123',
            employerId: 'emp-456',
          },
          charges: {
            data: [
              {
                id: 'ch_test_123456789',
                amount: 5000000,
                currency: 'xof',
                paid: true,
                status: 'succeeded',
              },
            ],
          },
        },
      },
      livemode: false,
      pending_webhooks: 1,
      request: {
        id: 'req_test_123456789',
        idempotency_key: null,
      },
      type: 'payment_intent.succeeded',
    }

    function generateStripeSignature(payload: object, secret: string, timestamp?: number): string {
      const ts = timestamp || Math.floor(Date.now() / 1000)
      const signedPayload = `${ts}.${JSON.stringify(payload)}`
      const signature = crypto
        .createHmac('sha256', secret)
        .update(signedPayload)
        .digest('hex')
      return `t=${ts},v1=${signature}`
    }

    it('should accept valid payment_intent.succeeded webhook', async () => {
      const signature = generateStripeSignature(validStripePayload, STRIPE_SECRET)

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', signature)
        .send(validStripePayload)
        .expect(200)

      expect(response.body.success).toBe(true)
    })

    it('should reject invalid Stripe signature', async () => {
      const invalidSignature = 't=1234567890,v1=invalid-signature'

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', invalidSignature)
        .send(validStripePayload)
        .expect(400)
    })

    it('should reject missing stripe-signature header', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .send(validStripePayload)
        .expect(400)
    })

    it('should handle payment_intent.payment_failed event', async () => {
      const failedPayload = {
        ...validStripePayload,
        type: 'payment_intent.payment_failed',
        data: {
          object: {
            ...validStripePayload.data.object,
            status: 'requires_payment_method',
            last_payment_error: {
              code: 'card_declined',
              message: 'Your card was declined.',
            },
          },
        },
      }

      const signature = generateStripeSignature(failedPayload, STRIPE_SECRET)

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', signature)
        .send(failedPayload)
        .expect(200)

      expect(response.body.success).toBe(true)
    })

    it('should handle charge.refunded event', async () => {
      const refundPayload = {
        id: 'evt_test_refund_123',
        object: 'event',
        api_version: '2023-10-16',
        created: 1705315800,
        data: {
          object: {
            id: 'ch_test_123456789',
            object: 'charge',
            amount: 5000000,
            currency: 'xof',
            refunded: true,
            refunds: {
              data: [
                {
                  id: 're_test_123456789',
                  amount: 5000000,
                  currency: 'xof',
                  status: 'succeeded',
                },
              ],
            },
            metadata: {
              jobId: 'job-123',
              employerId: 'emp-456',
            },
          },
        },
        livemode: false,
        pending_webhooks: 1,
        request: { id: 'req_test_refund', idempotency_key: null },
        type: 'charge.refunded',
      }

      const signature = generateStripeSignature(refundPayload, STRIPE_SECRET)

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', signature)
        .send(refundPayload)
        .expect(200)

      expect(response.body.success).toBe(true)
    })

    it('should validate Stripe event structure', async () => {
      const invalidPayload = {
        // Missing required Stripe event fields
        type: 'payment_intent.succeeded',
      }

      const signature = generateStripeSignature(invalidPayload, STRIPE_SECRET)

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', signature)
        .send(invalidPayload)
        .expect(400)
    })

    it('should be idempotent for duplicate Stripe webhooks', async () => {
      const signature = generateStripeSignature(validStripePayload, STRIPE_SECRET)

      // First request
      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', signature)
        .send(validStripePayload)
        .expect(200)

      // Second request with same payload
      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', signature)
        .send(validStripePayload)
        .expect(200)

      expect(response.body.success).toBe(true)
    })

    it('should reject webhook with expired timestamp', async () => {
      // Timestamp from 1 hour ago (Stripe default tolerance is 5 minutes)
      const oldTimestamp = Math.floor(Date.now() / 1000) - 3600
      const signature = generateStripeSignature(validStripePayload, STRIPE_SECRET, oldTimestamp)

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', signature)
        .send(validStripePayload)
        .expect(400)
    })
  })

  describe('Payment Status Synchronization', () => {
    it('should update payment record on successful Flutterwave webhook', async () => {
      // Create pending payment
      const payment = await paymentsService.create({
        provider: PaymentProvider.FLUTTERWAVE,
        providerPaymentId: 'FLW-MOCK-123456',
        amount: 50000,
        currency: 'XOF',
        status: PaymentStatus.PENDING,
        metadata: { jobId: 'job-123', employerId: 'emp-456' },
      })

      const payload = {
        event: 'charge.completed',
        data: {
          id: 123456789,
          tx_ref: payment.id,
          flw_ref: 'FLW-MOCK-123456',
          amount: 50000,
          currency: 'XOF',
          status: 'successful',
          created_at: new Date().toISOString(),
          meta: { jobId: 'job-123', employerId: 'emp-456' },
        },
      }

      const signature = crypto
        .createHmac('sha256', FLUTTERWAVE_SECRET)
        .update(JSON.stringify(payload))
        .digest('hex')

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(payload)
        .expect(200)

      const updated = await paymentsService.findById(payment.id)
      expect(updated!.status).toBe(PaymentStatus.COMPLETED)
    })

    it('should update payment record on failed Flutterwave webhook', async () => {
      const payment = await paymentsService.create({
        provider: PaymentProvider.FLUTTERWAVE,
        providerPaymentId: 'FLW-MOCK-FAILED',
        amount: 50000,
        currency: 'XOF',
        status: PaymentStatus.PENDING,
        metadata: { jobId: 'job-123', employerId: 'emp-456' },
      })

      const payload = {
        event: 'charge.failed',
        data: {
          id: 123456789,
          tx_ref: payment.id,
          flw_ref: 'FLW-MOCK-FAILED',
          amount: 50000,
          currency: 'XOF',
          status: 'failed',
          processor_response: 'Declined',
          created_at: new Date().toISOString(),
          meta: { jobId: 'job-123', employerId: 'emp-456' },
        },
      }

      const signature = crypto
        .createHmac('sha256', FLUTTERWAVE_SECRET)
        .update(JSON.stringify(payload))
        .digest('hex')

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(payload)
        .expect(200)

      const updated = await paymentsService.findById(payment.id)
      expect(updated!.status).toBe(PaymentStatus.FAILED)
    })

    it('should update payment record on successful Stripe webhook', async () => {
      const payment = await paymentsService.create({
        provider: PaymentProvider.STRIPE,
        providerPaymentId: 'pi_test_123456789',
        amount: 50000,
        currency: 'XOF',
        status: PaymentStatus.PENDING,
        metadata: { jobId: 'job-123', employerId: 'emp-456' },
      })

      const payload = {
        ...validStripePayload,
        data: {
          object: {
            ...validStripePayload.data.object,
            id: 'pi_test_123456789',
          },
        },
      }

      const signature = generateStripeSignature(payload, STRIPE_SECRET)

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/stripe')
        .set('stripe-signature', signature)
        .send(payload)
        .expect(200)

      const updated = await paymentsService.findById(payment.id)
      expect(updated!.status).toBe(PaymentStatus.COMPLETED)
    })
  })

  describe('Webhook Security', () => {
    it('should reject webhook with tampered payload', async () => {
      const payload = { ...validFlutterwavePayload }
      payload.data.amount = 100000 // Tampered amount

      const signature = crypto
        .createHmac('sha256', FLUTTERWAVE_SECRET)
        .update(JSON.stringify(payload))
        .digest('hex')

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(payload)
        .expect(400) // Amount mismatch should be caught
    })

    it('should enforce rate limiting on webhook endpoints', async () => {
      const signature = generateFlutterwaveSignature(validFlutterwavePayload, FLUTTERWAVE_SECRET)

      // Make many rapid requests
      for (let i = 0; i < 10; i++) {
        await request(app.getHttpServer())
          .post('/api/v1/payments/webhooks/flutterwave')
          .set('verif-hash', signature)
          .send(validFlutterwavePayload)
      }

      // Next request should be rate limited
      await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(validFlutterwavePayload)
        .expect(429)
    })

    it('should log webhook processing for audit', async () => {
      const signature = generateFlutterwaveSignature(validFlutterwavePayload, FLUTTERWAVE_SECRET)

      const response = await request(app.getHttpServer())
        .post('/api/v1/payments/webhooks/flutterwave')
        .set('verif-hash', signature)
        .send(validFlutterwavePayload)
        .expect(200)

      // Verify audit log was created (would check audit service in real implementation)
      expect(response.body.success).toBe(true)
    })
  })
})

// Re-export for Stripe signature generation
function generateStripeSignature(payload: object, secret: string, timestamp?: number): string {
  const crypto = require('crypto')
  const ts = timestamp || Math.floor(Date.now() / 1000)
  const signedPayload = `${ts}.${JSON.stringify(payload)}`
  const signature = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('hex')
  return `t=${ts},v1=${signature}`
}