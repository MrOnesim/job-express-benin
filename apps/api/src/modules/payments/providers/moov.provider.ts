/**
 * Job Express Bénin - Moov Money Provider
 * Moov Money API integration for Benin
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
export class MoovProvider extends PaymentProvider {
  readonly name = 'Moov Money';
  readonly code = PaymentProviderEnum.MOOV_MONEY;

  private readonly logger = new Logger(MoovProvider.name);
  private config: ProviderConfig;

  constructor(private configService: ConfigService) {
    super();
    this.config = {
      apiKey: configService.get<string>('MOOV_API_KEY') || '',
      apiSecret: configService.get<string>('MOOV_API_SECRET') || '',
      baseUrl: configService.get<string>('MOOV_BASE_URL') || 'https://api.moov.money/v1',
      callbackUrl: configService.get<string>('MOOV_CALLBACK_URL') || '',
      webhookSecret: configService.get<string>('MOOV_WEBHOOK_SECRET') || '',
    };
  }

  async initiatePayment(request: PaymentRequest): Promise<PaymentResponse> {
    this.logger.log(`Initiating Moov payment: ${request.amount} FCFA to ${request.phoneNumber}`);

    if (process.env.NODE_ENV === 'development') {
      return {
        success: true,
        transactionId: `moov_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        providerReference: `MOOV${Date.now()}`,
        ussdCode: `*155*2*${request.amount}#`,
        message: 'Payment initiated. Complete via USSD or Moov Money app.',
      };
    }

    try {
      throw new Error('Moov provider not configured for production');
    } catch (error) {
      this.logger.error(`Moov payment failed: ${error.message}`);
      return { success: false, message: 'Payment initiation failed' };
    }
  }

  async checkPaymentStatus(transactionId: string): Promise<PaymentStatus> {
    this.logger.log(`Checking Moov payment status: ${transactionId}`);

    if (process.env.NODE_ENV === 'development') {
      return {
        status: 'COMPLETED',
        providerTransactionId: `MOOV${Date.now()}`,
        paidAt: new Date(),
      };
    }

    try {
      throw new Error('Moov provider not configured for production');
    } catch (error) {
      this.logger.error(`Moov status check failed: ${error.message}`);
      return { status: 'FAILED', failureReason: error.message };
    }
  }

  async refund(request: RefundRequest): Promise<RefundResponse> {
    this.logger.log(`Processing Moov refund: ${request.providerTransactionId}`);

    if (process.env.NODE_ENV === 'development') {
      return {
        success: true,
        refundId: `moov_refund_${Date.now()}`,
        message: 'Refund processed',
      };
    }

    try {
      throw new Error('Moov provider not configured for production');
    } catch (error) {
      this.logger.error(`Moov refund failed: ${error.message}`);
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
      case 'success': return 'payment.completed';
      case 'failed': return 'payment.failed';
      case 'refunded': return 'refund.completed';
      case 'refund_failed': return 'refund.failed';
      default: return 'payment.failed';
    }
  }
}