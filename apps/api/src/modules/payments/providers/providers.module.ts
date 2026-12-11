/**
 * Job Express Bénin - Payment Providers Module
 * Register all payment providers
 */

import { Module } from '@nestjs/common';
import { MtnProvider } from './mtn.provider';
import { MoovProvider } from './moov.provider';
import { CeltiisProvider } from './celtiis.provider';
import { PaymentProviderFactory } from './provider.factory';

@Module({
  providers: [MtnProvider, MoovProvider, CeltiisProvider, PaymentProviderFactory],
  exports: [PaymentProviderFactory, MtnProvider, MoovProvider, CeltiisProvider],
})
export class ProvidersModule {}