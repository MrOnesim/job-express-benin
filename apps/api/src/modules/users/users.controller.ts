/**
 * Job Express Bénin - Users Controller
 * User management endpoints
 */

import {
  Controller,
  Get,
  Put,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';

import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { updateUserSchema } from '@job-express/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Current user profile' })
  async me(@CurrentUser() user: any) {
    return this.usersService.findById(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID (public profile)' })
  @ApiResponse({ status: 200, description: 'User profile' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findById(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Put('me')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  async updateMe(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(updateUserSchema)) data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      dateOfBirth?: string;
      gender?: string;
      profilePhotoUrl?: string;
    }
  ) {
    return this.usersService.updateProfile(user.id, {
      ...data,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
    });
  }

  @Put('me/availability')
  @ApiOperation({ summary: 'Update availability status' })
  @ApiResponse({ status: 200, description: 'Availability updated' })
  async updateAvailability(
    @CurrentUser() user: any,
    @Body() body: { isAvailable: boolean; status?: 'AVAILABLE' | 'BUSY' | 'OFFLINE' }
  ) {
    return this.usersService.updateAvailability(user.id, body.isAvailable, body.status);
  }

  // Admin endpoints
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Put('admin/:id/suspend')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Suspend user (admin)' })
  @ApiResponse({ status: 200, description: 'User suspended' })
  async suspendUser(
    @CurrentUser() admin: any,
    @Param('id') id: string,
    @Body('reason') reason: string
  ) {
    await this.usersService.suspendUser(admin.id, id, reason);
    return { success: true };
  }

  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Put('admin/:id/ban')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ban user (admin)' })
  @ApiResponse({ status: 200, description: 'User banned' })
  async banUser(
    @CurrentUser() admin: any,
    @Param('id') id: string,
    @Body('reason') reason: string
  ) {
    await this.usersService.banUser(admin.id, id, reason);
    return { success: true };
  }

  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @Put('admin/:id/activate')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate user (admin)' })
  @ApiResponse({ status: 200, description: 'User activated' })
  async activateUser(@CurrentUser() admin: any, @Param('id') id: string) {
    await this.usersService.activateUser(admin.id, id);
    return { success: true };
  }
}