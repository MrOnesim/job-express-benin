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
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger'
import { CompanyProfilesService } from './company-profiles.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { UserRole } from '@prisma/client'

@ApiTags('Company Profiles')
@Controller('company-profiles')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CompanyProfilesController {
  constructor(private companyProfilesService: CompanyProfilesService) {}

  @Get('me')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Get current user company profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.companyProfilesService.getProfile(userId)
  }

  @Put('me')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Create or update company profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  async updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body() data: {
      name: string
      slug?: string
      description?: string
      industry?: string
      size?: string
      website?: string
      foundedYear?: number
      location?: string
      logo?: string
      coverImage?: string
    }
  ) {
    return this.companyProfilesService.createOrUpdate(userId, data)
  }

  @Post('me/locations')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Add company location' })
  @ApiResponse({ status: 201, description: 'Location added successfully' })
  async addLocation(
    @CurrentUser('id') userId: string,
    @Body() data: {
      address: string
      city: string
      region?: string
      country: string
      isHeadquarters?: boolean
    }
  ) {
    return this.companyProfilesService.addLocation(userId, data)
  }

  @Put('me/locations/:locationId')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Update company location' })
  @ApiResponse({ status: 200, description: 'Location updated successfully' })
  async updateLocation(
    @CurrentUser('id') userId: string,
    @Param('locationId') locationId: string,
    @Body() data: Partial<{
      address: string
      city: string
      region: string
      country: string
      isHeadquarters: boolean
    }>
  ) {
    return this.companyProfilesService.updateLocation(userId, locationId, data)
  }

  @Delete('me/locations/:locationId')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete company location' })
  @ApiResponse({ status: 200, description: 'Location deleted successfully' })
  async deleteLocation(@CurrentUser('id') userId: string, @Param('locationId') locationId: string) {
    return this.companyProfilesService.deleteLocation(userId, locationId)
  }

  @Post('me/social-links')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Add social link' })
  @ApiResponse({ status: 201, description: 'Social link added successfully' })
  async addSocialLink(
    @CurrentUser('id') userId: string,
    @Body() data: { platform: string; url: string }
  ) {
    return this.companyProfilesService.addSocialLink(userId, data)
  }

  @Delete('me/social-links/:platform')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete social link' })
  @ApiResponse({ status: 200, description: 'Social link deleted successfully' })
  async deleteSocialLink(@CurrentUser('id') userId: string, @Param('platform') platform: string) {
    return this.companyProfilesService.deleteSocialLink(userId, platform)
  }

  @Get('me/stats')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Get company statistics' })
  @ApiResponse({ status: 200, description: 'Stats retrieved successfully' })
  async getStats(@CurrentUser('id') userId: string) {
    return this.companyProfilesService.getStats(userId)
  }

  @Get('me/followers')
  @Roles(UserRole.COMPANY)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Get company followers' })
  @ApiResponse({ status: 200, description: 'Followers retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getFollowers(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.companyProfilesService.getFollowers(userId, page, limit)
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get public company profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Profile not found' })
  async getPublicProfile(@Param('userId') userId: string) {
    return this.companyProfilesService.getPublicProfile(userId)
  }

  @Post(':companyId/follow')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Follow a company' })
  @ApiResponse({ status: 201, description: 'Company followed successfully' })
  async follow(@CurrentUser('id') userId: string, @Param('companyId') companyId: string) {
    return this.companyProfilesService.follow(userId, companyId)
  }

  @Delete(':companyId/follow')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unfollow a company' })
  @ApiResponse({ status: 200, description: 'Company unfollowed successfully' })
  async unfollow(@CurrentUser('id') userId: string, @Param('companyId') companyId: string) {
    return this.companyProfilesService.unfollow(userId, companyId)
  }
}