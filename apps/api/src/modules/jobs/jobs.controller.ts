/**
 * Job Express Bénin - Jobs Controller
 * Job management endpoints
 */

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';

import { JobsService } from './jobs.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { VerificationGuard, RequireVerification } from '../../common/guards/verification.guard';
import { VerificationLevel, UserRole, JobStatus, JobCategory } from '@prisma/client';
import {
  createJobSchema,
  updateJobSchema,
  jobFiltersSchema,
  jobResponseSchema,
} from '@job-express/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('Jobs')
@Controller('jobs')
export class JobsController {
  constructor(private jobsService: JobsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerificationGuard)
  @Roles(UserRole.CLIENT)
  @RequireVerification(VerificationLevel.PHONE_VERIFIED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new job posting' })
  @ApiResponse({ status: 201, description: 'Job created', schema: jobResponseSchema })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient verification level' })
  async create(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(createJobSchema)) data: any
  ) {
    return this.jobsService.create(user.id, data);
  }

  @Get()
  @ApiOperation({ summary: 'Search jobs with filters and geolocation' })
  @ApiResponse({ status: 200, description: 'Paginated jobs list' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async search(@Query(new ZodValidationPipe(jobFiltersSchema)) filters: any) {
    return this.jobsService.search({ ...filters, page: filters.page || 1, limit: filters.limit || 20 });
  }

  @Get('my-jobs')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user jobs (posted or applied)' })
  @ApiResponse({ status: 200, description: 'User jobs' })
  @ApiQuery({ name: 'status', required: false, enum: JobStatus })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async myJobs(
    @CurrentUser() user: any,
    @Query('status') status?: JobStatus,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.jobsService.getMyJobs(user.id, user.role, status, Number(page), Number(limit));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job by ID' })
  @ApiResponse({ status: 200, description: 'Job details', schema: jobResponseSchema })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async findById(@Param('id') id: string, @CurrentUser() user?: any) {
    return this.jobsService.findById(id, user?.id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update job (client only)' })
  @ApiResponse({ status: 200, description: 'Job updated', schema: jobResponseSchema })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateJobSchema)) data: any
  ) {
    return this.jobsService.update(user.id, id, data);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel job (client only)' })
  @ApiResponse({ status: 200, description: 'Job cancelled' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  async cancel(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body('reason') reason: string
  ) {
    return this.jobsService.cancel(user.id, id, reason);
  }

  @Put(':id/start')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Start job (client confirms worker can begin)' })
  @ApiResponse({ status: 200, description: 'Job started' })
  async start(@CurrentUser() user: any, @Param('id') id: string) {
    return this.jobsService.startJob(user.id, id);
  }

  @Put(':id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Complete job (client confirms work done)' })
  @ApiResponse({ status: 200, description: 'Job completed' })
  async complete(@CurrentUser() user: any, @Param('id') id: string) {
    return this.jobsService.completeJob(user.id, id);
  }
}