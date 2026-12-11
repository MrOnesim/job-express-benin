/**
 * Job Express Bénin - Payments Module
 * Payment processing and escrow management
 */

import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { EscrowService } from './escrow.service';
import { ProvidersModule } from './providers/providers.module';

@Module({
  imports: [ProvidersModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, EscrowService],
  exports: [PaymentsService, EscrowService],
})
export class PaymentsModule {}