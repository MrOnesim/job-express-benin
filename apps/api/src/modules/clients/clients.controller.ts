/**
 * Job Express Bénin - Clients Controller
 * Client-specific endpoints
 */

import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ClientsService } from './clients.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, PaymentProvider, TransactionStatus, EscrowStatus } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { z } from 'zod';

@ApiTags('Clients')
@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CLIENT)
@ApiBearerAuth()
export class ClientsController {
  constructor(private clientsService: ClientsService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get client dashboard summary' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
  async getDashboard(@CurrentUser() user: any) {
    return this.clientsService.getDashboardSummary(user.id);
  }

  @Get('spending')
  @ApiOperation({ summary: 'Get client spending summary' })
  @ApiResponse({ status: 200, description: 'Spending summary retrieved successfully' })
  async getSpending(@CurrentUser() user: any) {
    return this.clientsService.getClientSpending(user.id);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Get client transaction history' })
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
    return this.clientsService.getTransactions(user.id, Number(page), Number(limit), status);
  }

  @Get('escrows')
  @ApiOperation({ summary: 'Get client escrow accounts' })
  @ApiResponse({ status: 200, description: 'Escrows retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: EscrowStatus })
  async getEscrows(
    @CurrentUser() user: any,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('status') status?: EscrowStatus
  ) {
    return this.clientsService.getEscrows(user.id, Number(page), Number(limit), status);
  }

  @Get('wallet/balance')
  @ApiOperation({ summary: 'Get wallet balance' })
  @ApiResponse({ status: 200, description: 'Wallet balance retrieved successfully' })
  async getWalletBalance(@CurrentUser() user: any) {
    return this.clientsService.getWalletBalance(user.id);
  }

  @Post('wallet/fund')
  @ApiOperation({ summary: 'Fund wallet (top-up)' })
  @ApiResponse({ status: 200, description: 'Payment initiated' })
  async fundWallet(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(fundWalletSchema)) body: {
      amount: number;
      provider: PaymentProvider;
      phoneNumber: string;
    }
  ) {
    return this.clientsService.fundWallet(user.id, body.amount, body.provider, body.phoneNumber);
  }

  @Get('payment-methods')
  @ApiOperation({ summary: 'Get saved payment methods' })
  @ApiResponse({ status: 200, description: 'Payment methods retrieved successfully' })
  async getPaymentMethods(@CurrentUser() user: any) {
    return this.clientsService.getPaymentMethods(user.id);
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
    return this.clientsService.addPaymentMethod(user.id, body);
  }

  @Delete('payment-methods/:methodId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove payment method' })
  @ApiResponse({ status: 200, description: 'Payment method removed successfully' })
  async removePaymentMethod(@CurrentUser() user: any, @Param('methodId') methodId: string) {
    return this.clientsService.removePaymentMethod(user.id, methodId);
  }

  @Get('jobs/:jobId/funding-status')
  @ApiOperation({ summary: 'Get job funding status' })
  @ApiResponse({ status: 200, description: 'Funding status retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  @ApiResponse({ status: 403, description: 'Not your job' })
  async getJobFundingStatus(@CurrentUser() user: any, @Param('jobId') jobId: string) {
    return this.clientsService.getJobFundingStatus(user.id, jobId);
  }
}

// Validation schemas
const fundWalletSchema = z.object({
  amount: z.number().int().min(500),
  provider: z.enum(['MTN_MOBILE_MONEY', 'MOOV_MONEY', 'CELTIIS_CASH', 'FLUTTERWAVE', 'STRIPE']),
  phoneNumber: z.string().regex(/^(\+229|00229)?[0-9]{8}$/),
});

const addPaymentMethodSchema = z.object({
  provider: z.enum(['MTN_MOBILE_MONEY', 'MOOV_MONEY', 'CELTIIS_CASH', 'FLUTTERWAVE', 'STRIPE']),
  phoneNumber: z.string().regex(/^(\+229|00229)?[0-9]{8}$/),
  isDefault: z.boolean().optional(),
});