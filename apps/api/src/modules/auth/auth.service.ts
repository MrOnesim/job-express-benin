/**
 * Job Express Bénin - Auth Service
 * Authentication logic: registration, login, token management
 */

import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

import { PrismaService } from '../../prisma/prisma.service';
import { OtpService } from './otp.service';
import { UserRole, UserStatus, VerificationLevel } from '@prisma/client';
import { ERROR_CODES } from '@job-express/shared';
import { normalizeBeninPhone } from '@job-express/shared';

interface TokenPayload {
  sub: string;
  phoneNumber: string;
  role: UserRole;
  type: 'access' | 'refresh';
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly bcryptRounds = 12;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private otpService: OtpService,
  ) {}

  /**
   * Send OTP for registration or login
   */
  async sendOtp(phoneNumber: string, purpose: 'REGISTRATION' | 'LOGIN' | 'PHONE_CHANGE' | 'PASSWORD_RESET') {
    const normalizedPhone = normalizeBeninPhone(phoneNumber);

    // Check rate limit
    await this.otpService.checkRateLimit(normalizedPhone);

    // For registration, check if phone already exists
    if (purpose === 'REGISTRATION') {
      const existingUser = await this.prisma.user.findUnique({
        where: { phoneNumber: normalizedPhone },
      });

      if (existingUser) {
        throw new ConflictException({
          errorCode: ERROR_CODES.PHONE_ALREADY_REGISTERED,
          message: 'This phone number is already registered',
        });
      }
    }

    // For login/password reset, check if user exists
    if (purpose === 'LOGIN' || purpose === 'PASSWORD_RESET') {
      const user = await this.prisma.user.findUnique({
        where: { phoneNumber: normalizedPhone },
      });

      if (!user) {
        throw new UnauthorizedException({
          errorCode: ERROR_CODES.INVALID_CREDENTIALS,
          message: 'No account found with this phone number',
        });
      }

      if (user.status === UserStatus.SUSPENDED) {
        throw new UnauthorizedException({
          errorCode: ERROR_CODES.ACCOUNT_SUSPENDED,
          message: 'Account suspended. Contact support.',
        });
      }

      if (user.status === UserStatus.BANNED) {
        throw new UnauthorizedException({
          errorCode: ERROR_CODES.ACCOUNT_BANNED,
          message: 'Account banned.',
        });
      }
    }

    // Generate and send OTP
    const otp = await this.otpService.generateAndSend(normalizedPhone, purpose);

    this.logger.log(`OTP sent to ${normalizedPhone} for ${purpose}`);

    return {
      success: true,
      message: 'OTP sent successfully',
      expiresIn: this.configService.get<number>('OTP_EXPIRY_MINUTES') || 10,
    };
  }

  /**
   * Verify OTP and authenticate/register user
   */
  async verifyOtp(
    phoneNumber: string,
    code: string,
    purpose: 'REGISTRATION' | 'LOGIN' | 'PHONE_CHANGE' | 'PASSWORD_RESET',
    userData?: { firstName: string; lastName: string; role: UserRole; email?: string },
  ): Promise<{ user: any; tokens: AuthTokens }> {
    const normalizedPhone = normalizeBeninPhone(phoneNumber);

    // Verify OTP
    const isValid = await this.otpService.verify(normalizedPhone, code, purpose);

    if (!isValid) {
      throw new UnauthorizedException({
        errorCode: ERROR_CODES.OTP_INVALID,
        message: 'Invalid or expired OTP code',
      });
    }

    let user: any;

    if (purpose === 'REGISTRATION') {
      // Create new user
      if (!userData) {
        throw new BadRequestException('User data required for registration');
      }

      user = await this.prisma.user.create({
        data: {
          phoneNumber: normalizedPhone,
          email: userData.email,
          role: userData.role,
          firstName: userData.firstName,
          lastName: userData.lastName,
          status: UserStatus.ACTIVE,
          verificationLevel: VerificationLevel.PHONE_VERIFIED,
        },
      });

      // Create profile based on role
      if (userData.role === UserRole.WORKER) {
        await this.prisma.workerProfile.create({
          data: { userId: user.id },
        });
      } else if (userData.role === UserRole.CLIENT) {
        await this.prisma.clientProfile.create({
          data: { userId: user.id },
        });
      }

      this.logger.log(`New user registered: ${user.id} (${userData.role})`);
    } else {
      // Login or password reset - get existing user
      user = await this.prisma.user.findUnique({
        where: { phoneNumber: normalizedPhone },
      });

      if (!user) {
        throw new UnauthorizedException({
          errorCode: ERROR_CODES.INVALID_CREDENTIALS,
          message: 'User not found',
        });
      }

      // Update last login
      await this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });
    }

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Return user without sensitive data
    const { password: _, ...safeUser } = user;

    return { user: safeUser, tokens };
  }

  /**
   * Refresh access token
   */
  async refreshTokens(refreshToken: string): Promise<AuthTokens> {
    try {
      const payload = this.jwtService.verify<TokenPayload>(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'refresh-secret',
      });

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user || user.status !== UserStatus.ACTIVE) {
        throw new UnauthorizedException('User not found or inactive');
      }

      return this.generateTokens(user);
    } catch (error) {
      throw new UnauthorizedException({
        errorCode: ERROR_CODES.UNAUTHORIZED,
        message: 'Invalid or expired refresh token',
      });
    }
  }

  /**
   * Validate user from JWT payload
   */
  async validateUser(payload: TokenPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        phoneNumber: true,
        email: true,
        role: true,
        status: true,
        verificationLevel: true,
        firstName: true,
        lastName: true,
        profilePhotoUrl: true,
        isAvailable: true,
        availabilityStatus: true,
      },
    });

    if (!user || user.status !== UserStatus.ACTIVE) {
      return null;
    }

    return user;
  }

  /**
   * Change password (for password reset flow)
   */
  async changePassword(userId: string, newPassword: string): Promise<void> {
    const hashedPassword = await bcrypt.hash(newPassword, this.bcryptRounds);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  }

  /**
   * Generate access and refresh tokens
   */
  private async generateTokens(user: any): Promise<AuthTokens> {
    const payload: TokenPayload = {
      sub: user.id,
      phoneNumber: user.phoneNumber,
      role: user.role,
      type: 'access',
    };

    const refreshPayload: TokenPayload = {
      ...payload,
      type: 'refresh',
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(refreshPayload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'refresh-secret',
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
    });

    const expiresIn = this.parseExpiry(
      this.configService.get<string>('JWT_EXPIRES_IN') || '15m'
    );

    return { accessToken, refreshToken, expiresIn };
  }

  private parseExpiry(expiry: string): number {
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) return 900; // default 15m

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 3600;
      case 'd': return value * 86400;
      default: return 900;
    }
  }
}