/**
 * Job Express Bénin - MTN Mobile Money Provider
 * MTN MoMo API integration for Benin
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
export class MtnProvider extends PaymentProvider {
  readonly name = 'MTN Mobile Money';
  readonly code = PaymentProviderEnum.MTN_MOBILE_MONEY;

  private readonly logger = new Logger(MtnProvider.name);
  private config: ProviderConfig;

  constructor(private configService: ConfigService) {
    super();
    this.config = {
      apiKey: configService.get<string>('MTN_API_KEY') || '',
      apiSecret: configService.get<string>('MTN_API_SECRET') || '',
      baseUrl: configService.get<string>('MTN_BASE_URL') || 'https://api.mtn.com/v1',
      callbackUrl: configService.get<string>('MTN_CALLBACK_URL') || '',
      webhookSecret: configService.get<string>('MTN_WEBHOOK_SECRET') || '',
    };
  }

  async initiatePayment(request: PaymentRequest): Promise<PaymentResponse> {
    // In production, integrate with MTN MoMo API
    // This is a simplified implementation
    this.logger.log(`Initiating MTN payment: ${request.amount} FCFA to ${request.phoneNumber}`);

    if (process.env.NODE_ENV === 'development') {
      // Simulate successful payment initiation
      return {
        success: true,
        transactionId: `mtn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        providerReference: `MTN${Date.now()}`,
        ussdCode: `*155*1*${request.amount}#`,
        message: 'Payment initiated. Complete via USSD or MTN MoMo app.',
      };
    }

    try {
      // Real MTN API call would go here
      // const response = await this.httpService.post(`${this.config.baseUrl}/payment`, {...})
      // return this.mapResponse(response.data);

      throw new Error('MTN provider not configured for production');
    } catch (error) {
      this.logger.error(`MTN payment failed: ${error.message}`);
      return {
        success: false,
        message: 'Payment initiation failed',
      };
    }
  }

  async checkPaymentStatus(transactionId: string): Promise<PaymentStatus> {
    this.logger.log(`Checking MTN payment status: ${transactionId}`);

    if (process.env.NODE_ENV === 'development') {
      // Simulate status check
      return {
        status: 'COMPLETED',
        providerTransactionId: `MTN${Date.now()}`,
        paidAt: new Date(),
      };
    }

    try {
      // Real API call
      // const response = await this.httpService.get(`${this.config.baseUrl}/payment/${transactionId}`)
      // return this.mapStatus(response.data);

      throw new Error('MTN provider not configured for production');
    } catch (error) {
      this.logger.error(`MTN status check failed: ${error.message}`);
      return { status: 'FAILED', failureReason: error.message };
    }
  }

  async refund(request: RefundRequest): Promise<RefundResponse> {
    this.logger.log(`Processing MTN refund: ${request.providerTransactionId}`);

    if (process.env.NODE_ENV === 'development') {
      return {
        success: true,
        refundId: `mtn_refund_${Date.now()}`,
        message: 'Refund processed',
      };
    }

    try {
      // Real API call
      throw new Error('MTN provider not configured for production');
    } catch (error) {
      this.logger.error(`MTN refund failed: ${error.message}`);
      return { success: false, message: error.message };
    }
  }

  verifyWebhook(payload: WebhookPayload, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', this.config.webhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  parseWebhook(payload: any): WebhookPayload {
    // MTN-specific webhook parsing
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