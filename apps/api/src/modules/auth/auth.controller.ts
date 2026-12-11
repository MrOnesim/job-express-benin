/**
 * Job Express Bénin - Auth Controller
 * Authentication endpoints
 */

import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';

import { AuthService } from './auth.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { sendOtpSchema, verifyOtpSchema, authResponseSchema } from '@job-express/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post('send-otp')
  @ApiOperation({ summary: 'Send OTP code via SMS' })
  @ApiResponse({ status: 200, description: 'OTP sent successfully' })
  @ApiResponse({ status: 409, description: 'Phone already registered' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async sendOtp(@Body(new ZodValidationPipe(sendOtpSchema)) body: { phoneNumber: string; purpose: string }) {
    return this.authService.sendOtp(body.phoneNumber, body.purpose as any);
  }

  @Public()
  @Post('verify-otp')
  @ApiOperation({ summary: 'Verify OTP and authenticate/register' })
  @ApiResponse({ status: 200, description: 'Authentication successful', schema: authResponseSchema })
  @ApiResponse({ status: 401, description: 'Invalid or expired OTP' })
  async verifyOtp(@Body(new ZodValidationPipe(verifyOtpSchema)) body: {
    phoneNumber: string;
    code: string;
    purpose: string;
    firstName?: string;
    lastName?: string;
    role?: string;
    email?: string;
  }) {
    const userData = body.firstName && body.lastName && body.role
      ? {
          firstName: body.firstName,
          lastName: body.lastName,
          role: body.role as any,
          email: body.email,
        }
      : undefined;

    return this.authService.verifyOtp(
      body.phoneNumber,
      body.code,
      body.purpose as any,
      userData,
    );
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiResponse({ status: 200, description: 'Tokens refreshed' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(@Body('refreshToken') refreshToken: string) {
    return this.authService.refreshTokens(refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Current user' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async me(@CurrentUser() user: any) {
    return user;
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout (client-side token removal)' })
  @ApiResponse({ status: 200, description: 'Logged out' })
  async logout() {
    // In a stateless JWT system, logout is handled client-side
    // For server-side invalidation, implement a token blacklist
    return { success: true, message: 'Logged out successfully' };
  }
}