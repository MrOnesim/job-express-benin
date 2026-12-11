/**
 * Job Express Bénin - Payment Provider Factory
 * Factory to get the appropriate payment provider
 */

import { Injectable } from '@nestjs/common';
import { PaymentProvider } from './payment-provider.interface';
import { MtnProvider } from './mtn.provider';
import { MoovProvider } from './moov.provider';
import { CeltiisProvider } from './celtiis.provider';
import { PaymentProvider as PaymentProviderEnum } from '@prisma/client';

@Injectable()
export class PaymentProviderFactory {
  constructor(
    private mtnProvider: MtnProvider,
    private moovProvider: MoovProvider,
    private celtiisProvider: CeltiisProvider,
  ) {}

  getProvider(provider: PaymentProviderEnum): PaymentProvider {
    switch (provider) {
      case PaymentProviderEnum.MTN_MOBILE_MONEY:
        return this.mtnProvider;
      case PaymentProviderEnum.MOOV_MONEY:
        return this.moovProvider;
      case PaymentProviderEnum.CELTIIS_CASH:
        return this.celtiisProvider;
      default:
        throw new Error(`Unknown payment provider: ${provider}`);
    }
  }

  getAllProviders(): PaymentProvider[] {
    return [this.mtnProvider, this.moovProvider, this.celtiisProvider];
  }

  getProviderByCode(code: string): PaymentProvider {
    const provider = this.getAllProviders().find(p => p.code === code);
    if (!provider) {
      throw new Error(`Provider with code ${code} not found`);
    }
    return provider;
  }
}