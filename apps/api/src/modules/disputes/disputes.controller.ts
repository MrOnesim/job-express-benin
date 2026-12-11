/**
 * Job Express Bénin - Disputes Controller
 * Dispute endpoints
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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { DisputesService } from './disputes.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, DisputeReason, DisputeStatus } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  createDisputeSchema,
  submitEvidenceSchema,
  resolveDisputeSchema,
} from '@job-express/shared';

@ApiTags('Disputes')
@Controller('disputes')
export class DisputesController {
  constructor(private disputesService: DisputesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new dispute' })
  @ApiResponse({ status: 201, description: 'Dispute created successfully' })
  @ApiResponse({ status: 400, description: 'Cannot create dispute' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async createDispute(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(createDisputeSchema)) body: {
      jobId: string;
      reason: DisputeReason;
      description: string;
    }
  ) {
    return this.disputesService.createDispute(user.id, body.jobId, body.reason, body.description);
  }

  @Post('evidence')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit evidence for a dispute' })
  @ApiResponse({ status: 201, description: 'Evidence submitted successfully' })
  @ApiResponse({ status: 400, description: 'Cannot submit evidence' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async submitEvidence(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(submitEvidenceSchema)) body: {
      disputeId: string;
      type: string;
      content: string;
      description?: string;
    }
  ) {
    return this.disputesService.submitEvidence(user.id, body.disputeId, body.type, body.content, body.description);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user disputes' })
  @ApiResponse({ status: 200, description: 'Disputes retrieved successfully' })
  @ApiQuery({ name: 'role', required: false, enum: ['CLIENT', 'WORKER'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getUserDisputes(
    @CurrentUser() user: any,
    @Query('role') role: 'CLIENT' | 'WORKER',
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    // Determine role from user if not provided
    const userRole = role || (user.role === UserRole.CLIENT ? 'CLIENT' : 'WORKER');
    return this.disputesService.getUserDisputes(user.id, userRole, Number(page), Number(limit));
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get dispute statistics (admin)' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  async getDisputeStats() {
    return this.disputesService.getDisputeStats();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get dispute by ID' })
  @ApiResponse({ status: 200, description: 'Dispute retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Dispute not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getDispute(
    @Param('id') id: string,
    @CurrentUser() user: any
  ) {
    return this.disputesService.getDisputeById(id, user.id, user.role);
  }

  @Post(':id/resolve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resolve dispute (admin)' })
  @ApiResponse({ status: 200, description: 'Dispute resolved successfully' })
  @ApiResponse({ status: 400, description: 'Cannot resolve dispute' })
  @ApiResponse({ status: 403, description: 'Admin access required' })
  @ApiResponse({ status: 404, description: 'Dispute not found' })
  async resolveDispute(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(resolveDisputeSchema)) body: {
      resolution: {
        winner: 'WORKER' | 'CLIENT' | 'SPLIT';
        workerAmount: number;
        clientAmount: number;
        reasoning: string;
      };
    }
  ) {
    return this.disputesService.resolveDispute(user.id, id, body.resolution);
  }
}