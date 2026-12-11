import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger'
import { CandidateProfilesService } from './candidate-profiles.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { UserRole, ExperienceLevel, WorkMode, Currency, Availability, LanguageProficiency } from '@prisma/client'

@ApiTags('Candidate Profiles')
@Controller('candidate-profiles')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CandidateProfilesController {
  constructor(private candidateProfilesService: CandidateProfilesService) {}

  @Get('me')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Get current user candidate profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.candidateProfilesService.getProfile(userId)
  }

  @Put('me')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Create or update candidate profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  async updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body() data: {
      headline?: string
      summary?: string
      experienceLevel?: ExperienceLevel
      availability?: Availability
      expectedSalaryMin?: number
      expectedSalaryMax?: number
      currency?: Currency
      preferredWorkMode?: WorkMode
      preferredLocations?: string[]
      willingToRelocate?: boolean
      portfolioUrl?: string
      githubUrl?: string
      linkedinUrl?: string
    }
  ) {
    return this.candidateProfilesService.createOrUpdate(userId, data)
  }

  @Post('me/skills')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Add skill to profile' })
  @ApiResponse({ status: 201, description: 'Skill added successfully' })
  async addSkill(
    @CurrentUser('id') userId: string,
    @Body() data: { skillId: string; level: string }
  ) {
    return this.candidateProfilesService.addSkill(userId, data.skillId, data.level)
  }

  @Delete('me/skills/:skillId')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove skill from profile' })
  @ApiResponse({ status: 200, description: 'Skill removed successfully' })
  async removeSkill(@CurrentUser('id') userId: string, @Param('skillId') skillId: string) {
    return this.candidateProfilesService.removeSkill(userId, skillId)
  }

  @Post('me/educations')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Add education' })
  @ApiResponse({ status: 201, description: 'Education added successfully' })
  async addEducation(
    @CurrentUser('id') userId: string,
    @Body() data: {
      institution: string
      degree: string
      fieldOfStudy: string
      startDate: Date
      endDate?: Date
      current?: boolean
      description?: string
    }
  ) {
    return this.candidateProfilesService.addEducation(userId, data)
  }

  @Put('me/educations/:educationId')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Update education' })
  @ApiResponse({ status: 200, description: 'Education updated successfully' })
  async updateEducation(
    @CurrentUser('id') userId: string,
    @Param('educationId') educationId: string,
    @Body() data: Partial<{
      institution: string
      degree: string
      fieldOfStudy: string
      startDate: Date
      endDate: Date
      current: boolean
      description: string
    }>
  ) {
    return this.candidateProfilesService.updateEducation(userId, educationId, data)
  }

  @Delete('me/educations/:educationId')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete education' })
  @ApiResponse({ status: 200, description: 'Education deleted successfully' })
  async deleteEducation(@CurrentUser('id') userId: string, @Param('educationId') educationId: string) {
    return this.candidateProfilesService.deleteEducation(userId, educationId)
  }

  @Post('me/experiences')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Add work experience' })
  @ApiResponse({ status: 201, description: 'Experience added successfully' })
  async addExperience(
    @CurrentUser('id') userId: string,
    @Body() data: {
      company: string
      position: string
      description?: string
      startDate: Date
      endDate?: Date
      current?: boolean
      location?: string
    }
  ) {
    return this.candidateProfilesService.addExperience(userId, data)
  }

  @Put('me/experiences/:experienceId')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Update work experience' })
  @ApiResponse({ status: 200, description: 'Experience updated successfully' })
  async updateExperience(
    @CurrentUser('id') userId: string,
    @Param('experienceId') experienceId: string,
    @Body() data: Partial<{
      company: string
      position: string
      description: string
      startDate: Date
      endDate: Date
      current: boolean
      location: string
    }>
  ) {
    return this.candidateProfilesService.updateExperience(userId, experienceId, data)
  }

  @Delete('me/experiences/:experienceId')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete work experience' })
  @ApiResponse({ status: 200, description: 'Experience deleted successfully' })
  async deleteExperience(@CurrentUser('id') userId: string, @Param('experienceId') experienceId: string) {
    return this.candidateProfilesService.deleteExperience(userId, experienceId)
  }

  @Post('me/certifications')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Add certification' })
  @ApiResponse({ status: 201, description: 'Certification added successfully' })
  async addCertification(
    @CurrentUser('id') userId: string,
    @Body() data: {
      name: string
      issuer: string
      issueDate: Date
      expiryDate?: Date
      credentialId?: string
      credentialUrl?: string
    }
  ) {
    return this.candidateProfilesService.addCertification(userId, data)
  }

  @Delete('me/certifications/:certificationId')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete certification' })
  @ApiResponse({ status: 200, description: 'Certification deleted successfully' })
  async deleteCertification(@CurrentUser('id') userId: string, @Param('certificationId') certificationId: string) {
    return this.candidateProfilesService.deleteCertification(userId, certificationId)
  }

  @Post('me/languages')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Add language' })
  @ApiResponse({ status: 201, description: 'Language added successfully' })
  async addLanguage(
    @CurrentUser('id') userId: string,
    @Body() data: { language: string; proficiency: LanguageProficiency }
  ) {
    return this.candidateProfilesService.addLanguage(userId, data)
  }

  @Delete('me/languages/:language')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete language' })
  @ApiResponse({ status: 200, description: 'Language deleted successfully' })
  async deleteLanguage(@CurrentUser('id') userId: string, @Param('language') language: string) {
    return this.candidateProfilesService.deleteLanguage(userId, language)
  }

  @Post('me/preferred-categories/:categoryId')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Add preferred category' })
  @ApiResponse({ status: 201, description: 'Category added successfully' })
  async addPreferredCategory(@CurrentUser('id') userId: string, @Param('categoryId') categoryId: string) {
    return this.candidateProfilesService.addPreferredCategory(userId, categoryId)
  }

  @Delete('me/preferred-categories/:categoryId')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove preferred category' })
  @ApiResponse({ status: 200, description: 'Category removed successfully' })
  async removePreferredCategory(@CurrentUser('id') userId: string, @Param('categoryId') categoryId: string) {
    return this.candidateProfilesService.removePreferredCategory(userId, categoryId)
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get public candidate profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Profile not found' })
  async getPublicProfile(@Param('userId') userId: string) {
    return this.candidateProfilesService.getPublicProfile(userId)
  }
}