/**
 * Job Express Bénin - Payment Provider Interface
 * Abstract interface for mobile money providers
 */

import { PaymentProvider as PaymentProviderEnum } from '@prisma/client';

export interface PaymentRequest {
  phoneNumber: string;
  amount: number; // In FCFA
  reference: string;
  description: string;
  callbackUrl: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId?: string;
  providerReference?: string;
  message?: string;
  redirectUrl?: string;
  ussdCode?: string;
}

export interface PaymentStatus {
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  providerTransactionId?: string;
  amount?: number;
  paidAt?: Date;
  failureReason?: string;
}

export interface RefundRequest {
  providerTransactionId: string;
  amount: number;
  reason: string;
}

export interface RefundResponse {
  success: boolean;
  refundId?: string;
  message?: string;
}

export interface WebhookPayload {
  event: 'payment.completed' | 'payment.failed' | 'refund.completed' | 'refund.failed';
  transactionId: string;
  providerTransactionId: string;
  amount: number;
  phoneNumber: string;
  status: string;
  metadata?: Record<string, unknown>;
  signature: string;
}

export interface ProviderConfig {
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  callbackUrl: string;
  webhookSecret: string;
}

export abstract class PaymentProvider {
  abstract readonly name: string;
  abstract readonly code: PaymentProviderEnum;

  abstract initiatePayment(request: PaymentRequest): Promise<PaymentResponse>;
  abstract checkPaymentStatus(transactionId: string): Promise<PaymentStatus>;
  abstract refund(request: RefundRequest): Promise<RefundResponse>;
  abstract verifyWebhook(payload: any, signature: string): boolean;
  abstract parseWebhook(payload: any): WebhookPayload;
}