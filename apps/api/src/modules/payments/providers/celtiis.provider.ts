/**
 * Job Express Bénin - Celtiis Cash Provider
 * Celtiis Cash API integration for Benin
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

import {
  PaymentProvider,
  PaymentRequest,
  PaymentResponse,
  PaymentStatus,
  RefundRequest,
  RefundResponse,
  WebhookPayload,
  ProviderConfig,
} from './payment-provider.interface';
import { PaymentProvider as PaymentProviderEnum } from '@prisma/client';

@Injectable()
export class CeltiisProvider extends PaymentProvider {
  readonly name = 'Celtiis Cash';
  readonly code = PaymentProviderEnum.CELTIIS_CASH;

  private readonly logger = new Logger(CeltiisProvider.name);
  private config: ProviderConfig;

  constructor(private configService: ConfigService) {
    super();
    this.config = {
      apiKey: configService.get<string>('CELTIIS_API_KEY') || '',
      apiSecret: configService.get<string>('CELTIIS_API_SECRET') || '',
      baseUrl: configService.get<string>('CELTIIS_BASE_URL') || 'https://api.celtiis.com/v1',
      callbackUrl: configService.get<string>('CELTIIS_CALLBACK_URL') || '',
      webhookSecret: configService.get<string>('CELTIIS_WEBHOOK_SECRET') || '',
    };
  }

  async initiatePayment(request: PaymentRequest): Promise<PaymentResponse> {
    this.logger.log(`Initiating Celtiis payment: ${request.amount} FCFA to ${request.phoneNumber}`);

    if (process.env.NODE_ENV === 'development') {
      return {
        success: true,
        transactionId: `celtiis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        providerReference: `CELTIIS${Date.now()}`,
        ussdCode: `*177*${request.amount}#`,
        message: 'Payment initiated. Complete via USSD or Celtiis app.',
      };
    }

    try {
      throw new Error('Celtiis provider not configured for production');
    } catch (error) {
      this.logger.error(`Celtiis payment failed: ${error.message}`);
      return { success: false, message: 'Payment initiation failed' };
    }
  }

  async checkPaymentStatus(transactionId: string): Promise<PaymentStatus> {
    this.logger.log(`Checking Celtiis payment status: ${transactionId}`);

    if (process.env.NODE_ENV === 'development') {
      return {
        status: 'COMPLETED',
        providerTransactionId: `CELTIIS${Date.now()}`,
        paidAt: new Date(),
      };
    }

    try {
      throw new Error('Celtiis provider not configured for production');
    } catch (error) {
      this.logger.error(`Celtiis status check failed: ${error.message}`);
      return { status: 'FAILED', failureReason: error.message };
    }
  }

  async refund(request: RefundRequest): Promise<RefundResponse> {
    this.logger.log(`Processing Celtiis refund: ${request.providerTransactionId}`);

    if (process.env.NODE_ENV === 'development') {
      return {
        success: true,
        refundId: `celtiis_refund_${Date.now()}`,
        message: 'Refund processed',
      };
    }

    try {
      throw new Error('Celtiis provider not configured for production');
    } catch (error) {
      this.logger.error(`Celtiis refund failed: ${error.message}`);
      return { success: false, message: error.message };
    }
  }

  verifyWebhook(payload: WebhookPayload, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', this.config.webhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex');

    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  }

  parseWebhook(payload: any): WebhookPayload {
    return {
      event: this.mapEvent(payload.status),
      transactionId: payload.transaction_id,
      providerTransactionId: payload.provider_reference,
      amount: payload.amount,
      phoneNumber: payload.phone_number,
      status: payload.status,
      metadata: payload.metadata,
      signature: payload.signature,
    };
  }

  private mapEvent(status: string): WebhookPayload['event'] {
    switch (status) {
      case 'completed': return 'payment.completed';
      case 'failed': return 'payment.failed';
      case 'refunded': return 'refund.completed';
      case 'refund_failed': return 'refund.failed';
      default: return 'payment.failed';
    }
  }
}