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
import { ApplicationsService } from './applications.service'
import { CreateApplicationDto } from './dto/create-application.dto'
import { UpdateApplicationStatusDto, ScheduleInterviewDto } from './dto/update-application.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { UserRole, ApplicationStatus } from '@prisma/client'

@ApiTags('Applications')
@Controller('applications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ApplicationsController {
  constructor(private applicationsService: ApplicationsService) {}

  @Post()
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Apply to a job' })
  @ApiResponse({ status: 201, description: 'Application submitted successfully' })
  @ApiResponse({ status: 409, description: 'Already applied to this job' })
  @ApiResponse({ status: 400, description: 'Job not accepting applications' })
  async create(@CurrentUser('id') candidateId: string, @Body() dto: CreateApplicationDto) {
    return this.applicationsService.create(candidateId, dto)
  }

  @Get('my-applications')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Get current user applications' })
  @ApiResponse({ status: 200, description: 'Applications retrieved successfully' })
  async getMyApplications(
    @CurrentUser('id') candidateId: string,
    @Query('status') status?: ApplicationStatus,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.applicationsService.findAll(candidateId, status, page, limit)
  }

  @Get('company-applications')
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Get applications for company jobs' })
  @ApiResponse({ status: 200, description: 'Applications retrieved successfully' })
  async getCompanyApplications(
    @CurrentUser('id') companyId: string,
    @Query('jobId') jobId?: string,
    @Query('status') status?: ApplicationStatus,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.applicationsService.findCompanyApplications(companyId, jobId, status, page, limit)
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get application statistics' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  async getStats(
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: UserRole
  ) {
    if (role === UserRole.CANDIDATE) {
      return this.applicationsService.getStats(userId, undefined)
    }
    if (role === UserRole.COMPANY) {
      return this.applicationsService.getStats(undefined, userId)
    }
    return {}
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get application by ID' })
  @ApiResponse({ status: 200, description: 'Application retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Application not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async findOne(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole
  ) {
    return this.applicationsService.findOne(id, userId, userRole)
  }

  @Put(':id/status')
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Update application status' })
  @ApiResponse({ status: 200, description: 'Status updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async updateStatus(
    @Param('id') id: string,
    @CurrentUser('id') companyId: string,
    @Body() dto: UpdateApplicationStatusDto
  ) {
    return this.applicationsService.updateStatus(id, companyId, dto)
  }

  @Post(':id/interview')
  @Roles(UserRole.COMPANY, UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Schedule interview' })
  @ApiResponse({ status: 200, description: 'Interview scheduled successfully' })
  @ApiResponse({ status: 400, description: 'Application not in interviewing status' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async scheduleInterview(
    @Param('id') id: string,
    @CurrentUser('id') companyId: string,
    @Body() dto: ScheduleInterviewDto
  ) {
    return this.applicationsService.scheduleInterview(id, companyId, dto)
  }

  @Delete(':id')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Withdraw application' })
  @ApiResponse({ status: 200, description: 'Application withdrawn successfully' })
  @ApiResponse({ status: 400, description: 'Cannot withdraw in current status' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async withdraw(@Param('id') id: string, @CurrentUser('id') candidateId: string) {
    return this.applicationsService.withdraw(id, candidateId)
  }
}