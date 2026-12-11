/**
 * Job Express Bénin - Workers Controller
 * Worker-specific endpoints
 */

import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { WorkersService } from './workers.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, PaymentProvider, TransactionStatus } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { z } from 'zod';

@ApiTags('Workers')
@Controller('workers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.WORKER)
@ApiBearerAuth()
export class WorkersController {
  constructor(private workersService: WorkersService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get worker dashboard summary' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
  async getDashboard(@CurrentUser() user: any) {
    return this.workersService.getDashboardSummary(user.id);
  }

  @Get('earnings')
  @ApiOperation({ summary: 'Get worker earnings summary' })
  @ApiResponse({ status: 200, description: 'Earnings summary retrieved successfully' })
  async getEarnings(@CurrentUser() user: any) {
    return this.workersService.getWorkerEarnings(user.id);
  }

  @Get('earnings/chart')
  @ApiOperation({ summary: 'Get earnings by period (for charts)' })
  @ApiResponse({ status: 200, description: 'Earnings chart data retrieved successfully' })
  @ApiQuery({ name: 'period', required: false, enum: ['week', 'month', 'year'] })
  async getEarningsChart(
    @CurrentUser() user: any,
    @Query('period') period: 'week' | 'month' | 'year' = 'month'
  ) {
    return this.workersService.getEarningsByPeriod(user.id, period);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Get worker transaction history' })
  @ApiResponse({ status: 200, description: 'Transactions retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: TransactionStatus })
  async getTransactions(
    @CurrentUser() user: any,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('status') status?: TransactionStatus
  ) {
    return this.workersService.getTransactions(user.id, Number(page), Number(limit), status);
  }

  @Get('escrows')
  @ApiOperation({ summary: 'Get worker escrow accounts (jobs worked on)' })
  @ApiResponse({ status: 200, description: 'Escrows retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getEscrows(
    @CurrentUser() user: any,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.workersService.getEscrows(user.id, Number(page), Number(limit));
  }

  @Post('withdraw')
  @ApiOperation({ summary: 'Request withdrawal' })
  @ApiResponse({ status: 200, description: 'Withdrawal initiated' })
  async requestWithdrawal(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(withdrawalSchema)) body: {
      amount: number;
      provider: PaymentProvider;
      phoneNumber: string;
    }
  ) {
    return this.workersService.requestWithdrawal(user.id, body.amount, body.provider, body.phoneNumber);
  }

  @Get('withdrawals')
  @ApiOperation({ summary: 'Get withdrawal history' })
  @ApiResponse({ status: 200, description: 'Withdrawals retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getWithdrawals(
    @CurrentUser() user: any,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.workersService.getWithdrawals(user.id, Number(page), Number(limit));
  }

  @Get('payment-methods')
  @ApiOperation({ summary: 'Get saved payment methods' })
  @ApiResponse({ status: 200, description: 'Payment methods retrieved successfully' })
  async getPaymentMethods(@CurrentUser() user: any) {
    return this.workersService.getPaymentMethods(user.id);
  }

  @Post('payment-methods')
  @ApiOperation({ summary: 'Add payment method' })
  @ApiResponse({ status: 201, description: 'Payment method added successfully' })
  async addPaymentMethod(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(addPaymentMethodSchema)) body: {
      provider: PaymentProvider;
      phoneNumber: string;
      isDefault?: boolean;
    }
  ) {
    return this.workersService.addPaymentMethod(user.id, body);
  }
}

// Validation schemas
const withdrawalSchema = z.object({
  amount: z.number().int().min(1000),
  provider: z.enum(['MTN_MOBILE_MONEY', 'MOOV_MONEY', 'CELTIIS_CASH', 'FLUTTERWAVE', 'STRIPE']),
  phoneNumber: z.string().regex(/^(\+229|00229)?[0-9]{8}$/),
});

const addPaymentMethodSchema = z.object({
  provider: z.enum(['MTN_MOBILE_MONEY', 'MOOV_MONEY', 'CELTIIS_CASH', 'FLUTTERWAVE', 'STRIPE']),
  phoneNumber: z.string().regex(/^(\+229|00229)?[0-9]{8}$/),
  isDefault: z.boolean().optional(),
});