import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger'
import { SavedJobsService } from './saved-jobs.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { UserRole } from '@prisma/client'

@ApiTags('Saved Jobs')
@Controller('saved-jobs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CANDIDATE)
@ApiBearerAuth()
export class SavedJobsController {
  constructor(private savedJobsService: SavedJobsService) {}

  @Post(':jobId')
  @ApiOperation({ summary: 'Save a job' })
  @ApiResponse({ status: 201, description: 'Job saved successfully' })
  @ApiResponse({ status: 409, description: 'Job already saved' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async save(@CurrentUser('id') candidateId: string, @Param('jobId') jobId: string) {
    return this.savedJobsService.save(candidateId, jobId)
  }

  @Delete(':jobId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unsave a job' })
  @ApiResponse({ status: 200, description: 'Job removed from saved jobs' })
  @ApiResponse({ status: 404, description: 'Saved job not found' })
  async unsave(@CurrentUser('id') candidateId: string, @Param('jobId') jobId: string) {
    return this.savedJobsService.unsave(candidateId, jobId)
  }

  @Get()
  @ApiOperation({ summary: 'Get saved jobs' })
  @ApiResponse({ status: 200, description: 'Saved jobs retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @CurrentUser('id') candidateId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.savedJobsService.findAll(candidateId, page, limit)
  }

  @Get(':jobId/check')
  @ApiOperation({ summary: 'Check if job is saved' })
  @ApiResponse({ status: 200, description: 'Saved status retrieved' })
  async isSaved(@CurrentUser('id') candidateId: string, @Param('jobId') jobId: string) {
    return this.savedJobsService.isSaved(candidateId, jobId)
  }

  @Get('count')
  @ApiOperation({ summary: 'Get saved jobs count' })
  @ApiResponse({ status: 200, description: 'Count retrieved successfully' })
  async getCount(@CurrentUser('id') candidateId: string) {
    return this.savedJobsService.getCount(candidateId)
  }
}