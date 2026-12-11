import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger'
import { JobsService } from './jobs.service'
import { CreateJobDto } from './dto/create-job.dto'
import { UpdateJobDto } from './dto/update-job.dto'
import { JobSearchDto } from './dto/job-search.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { UserRole, JobStatus } from '@prisma/client'

@ApiTags('Jobs')
@Controller('jobs')
export class JobsController {
  constructor(private jobsService: JobsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new job posting' })
  @ApiResponse({ status: 201, description: 'Job created successfully' })
  @ApiResponse({ status: 403, description: 'Only companies can create jobs' })
  async create(@CurrentUser('id') companyId: string, @Body() dto: CreateJobDto) {
    return this.jobsService.create(companyId, dto)
  }

  @Get()
  @ApiOperation({ summary: 'Search jobs with filters' })
  @ApiResponse({ status: 200, description: 'Jobs retrieved successfully' })
  async findAll(@Query() dto: JobSearchDto) {
    return this.jobsService.findAll(dto)
  }

  @Get('featured')
  @ApiOperation({ summary: 'Get featured jobs' })
  @ApiResponse({ status: 200, description: 'Featured jobs retrieved successfully' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getFeatured(@Query('limit') limit?: number) {
    return this.jobsService.getFeaturedJobs(limit)
  }

  @Get('urgent')
  @ApiOperation({ summary: 'Get urgent jobs' })
  @ApiResponse({ status: 200, description: 'Urgent jobs retrieved successfully' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getUrgent(@Query('limit') limit?: number) {
    return this.jobsService.getUrgentJobs(limit)
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get job statistics' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  async getStats(@CurrentUser('id') userId: string, @CurrentUser('role') role: UserRole) {
    const companyId = role === UserRole.COMPANY ? userId : undefined
    return this.jobsService.getStats(companyId)
  }

  @Get('my-jobs')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current company jobs' })
  @ApiResponse({ status: 200, description: 'Company jobs retrieved successfully' })
  async getMyJobs(
    @CurrentUser('id') companyId: string,
    @Query('status') status?: JobStatus,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.jobsService.getCompanyJobs(companyId, status, page, limit)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job by ID' })
  @ApiResponse({ status: 200, description: 'Job retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async findOne(@Param('id') id: string) {
    return this.jobsService.findOne(id)
  }

  @Get(':id/related')
  @ApiOperation({ summary: 'Get related jobs' })
  @ApiResponse({ status: 200, description: 'Related jobs retrieved successfully' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getRelated(@Param('id') id: string, @Query('limit') limit?: number) {
    return this.jobsService.getRelatedJobs(id, limit)
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update job' })
  @ApiResponse({ status: 200, description: 'Job updated successfully' })
  @ApiResponse({ status: 403, description: 'You can only update your own jobs' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async update(
    @Param('id') id: string,
    @CurrentUser('id') companyId: string,
    @Body() dto: UpdateJobDto
  ) {
    return this.jobsService.update(id, companyId, dto)
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete job' })
  @ApiResponse({ status: 200, description: 'Job deleted successfully' })
  @ApiResponse({ status: 403, description: 'You can only delete your own jobs' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async delete(@Param('id') id: string, @CurrentUser('id') companyId: string) {
    return this.jobsService.delete(id, companyId)
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish job' })
  @ApiResponse({ status: 200, description: 'Job published successfully' })
  @ApiResponse({ status: 400, description: 'Job can only be published from draft or rejected status' })
  @ApiResponse({ status: 403, description: 'You can only publish your own jobs' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async publish(@Param('id') id: string, @CurrentUser('id') companyId: string) {
    return this.jobsService.publish(id, companyId)
  }

  @Post(':id/unpublish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unpublish job' })
  @ApiResponse({ status: 200, description: 'Job unpublished successfully' })
  @ApiResponse({ status: 403, description: 'You can only unpublish your own jobs' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async unpublish(@Param('id') id: string, @CurrentUser('id') companyId: string) {
    return this.jobsService.unpublish(id, companyId)
  }
}