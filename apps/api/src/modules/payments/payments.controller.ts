/**
 * Job Express Bénin - Payments Controller
 * Payment endpoints
 */

import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Headers,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { Request } from 'express';

import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, PaymentProvider } from '@prisma/client';
import { fundJobSchema, releasePaymentSchema, refundPaymentSchema, withdrawalSchema } from '@job-express/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('fund-job')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Fund job escrow (client pays)' })
  @ApiResponse({ status: 200, description: 'Payment initiated' })
  async fundJob(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(fundJobSchema)) body: {
      jobId: string;
      provider: PaymentProvider;
      phoneNumber: string;
      amount: number;
    }
  ) {
    return this.paymentsService.fundJob(user.id, body.jobId, body.provider, body.phoneNumber, body.amount);
  }

  @Post('release')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Release payment to worker (client confirms completion)' })
  @ApiResponse({ status: 200, description: 'Payment released' })
  async releasePayment(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(releasePaymentSchema)) body: { escrowAccountId: string; jobId: string }
  ) {
    return this.paymentsService.releasePayment(user.id, body.jobId);
  }

  @Post('refund')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Request refund' })
  @ApiResponse({ status: 200, description: 'Refund processed' })
  async requestRefund(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(refundPaymentSchema)) body: { escrowAccountId: string; reason: string }
  ) {
    // Get jobId from escrow
    const escrow = await this.paymentsService['prisma'].escrowAccount.findUnique({
      where: { id: body.escrowAccountId },
    });

    if (!escrow) {
      throw new Error('Escrow not found');
    }

    return this.paymentsService.requestRefund(user.id, escrow.jobId, body.reason);
  }

  @Post('withdraw')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.WORKER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Request withdrawal (worker)' })
  @ApiResponse({ status: 200, description: 'Withdrawal initiated' })
  async requestWithdrawal(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(withdrawalSchema)) body: {
      amount: number;
      provider: PaymentProvider;
      phoneNumber: string;
    }
  ) {
    return this.paymentsService.requestWithdrawal(user.id, body.amount, body.provider, body.phoneNumber);
  }

  @Get('transactions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user transaction history' })
  @ApiResponse({ status: 200, description: 'Paginated transactions' })
  async getTransactions(
    @CurrentUser() user: any,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.paymentsService.getUserTransactions(user.id, Number(page), Number(limit));
  }

  @Get('transactions/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get transaction by ID' })
  @ApiResponse({ status: 200, description: 'Transaction details' })
  async getTransaction(@Param('id') id: string) {
    return this.paymentsService.getTransactionById(id);
  }

  // Webhook endpoints (no auth, called by payment providers)
  @Post('webhook/:provider')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Payment provider webhook' })
  @ApiHeader({ name: 'x-signature', required: true, description: 'Webhook signature' })
  async handleWebhook(
    @Param('provider') provider: PaymentProvider,
    @Headers('x-signature') signature: string,
    @Req() req: RawBodyRequest<Request>
  ) {
    return this.paymentsService.handleWebhook(provider, req.body, signature);
  }
}