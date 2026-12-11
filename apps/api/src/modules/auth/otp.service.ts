/**
 * Job Express Bénin - OTP Service
 * Generate, send, and verify OTP codes
 */

import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { generateOTP } from '@job-express/shared';
import { ERROR_CODES } from '@job-express/shared';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  /**
   * Generate and send OTP (in production, integrate with SMS provider)
   */
  async generateAndSend(
    phoneNumber: string,
    purpose: 'REGISTRATION' | 'LOGIN' | 'PHONE_CHANGE' | 'PASSWORD_RESET'
  ): Promise<string> {
    const code = generateOTP();
    const expiresInMinutes = this.configService.get<number>('OTP_EXPIRY_MINUTES') || 10;
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);
    const maxAttempts = this.configService.get<number>('MAX_OTP_ATTEMPTS') || 3;

    // Invalidate previous OTPs for this phone/purpose
    await this.prisma.otpCode.updateMany({
      where: {
        phoneNumber,
        purpose,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { usedAt: new Date() },
    });

    // Create new OTP
    await this.prisma.otpCode.create({
      data: {
        phoneNumber,
        code,
        purpose,
        expiresAt,
        attempts: 0,
      },
    });

    // TODO: Integrate with SMS provider (Twilio, Africa's Talking, local provider)
    // For development, log the OTP
    if (process.env.NODE_ENV === 'development') {
      this.logger.warn(`🔐 OTP for ${phoneNumber} (${purpose}): ${code}`);
    } else {
      // await this.sendSms(phoneNumber, `Votre code Job Express: ${code}. Valide ${expiresInMinutes} min.`);
    }

    return code;
  }

  /**
   * Verify OTP code
   */
  async verify(
    phoneNumber: string,
    code: string,
    purpose: 'REGISTRATION' | 'LOGIN' | 'PHONE_CHANGE' | 'PASSWORD_RESET'
  ): Promise<boolean> {
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: {
        phoneNumber,
        purpose,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      return false;
    }

    // Check attempts
    const maxAttempts = this.configService.get<number>('MAX_OTP_ATTEMPTS') || 3;
    if (otpRecord.attempts >= maxAttempts) {
      await this.prisma.otpCode.update({
        where: { id: otpRecord.id },
        data: { usedAt: new Date() },
      });
      throw new BadRequestException({
        errorCode: ERROR_CODES.OTP_RATE_LIMIT,
        message: 'Too many attempts. Request a new code.',
      });
    }

    // Increment attempts
    await this.prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });

    // Verify code
    if (otpRecord.code !== code) {
      return false;
    }

    // Mark as used
    await this.prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    });

    return true;
  }

  /**
   * Check rate limit for OTP requests
   */
  async checkRateLimit(phoneNumber: string): Promise<void> {
    const limitPerHour = this.configService.get<number>('OTP_RATE_LIMIT_PER_HOUR') || 5;
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const recentRequests = await this.prisma.otpCode.count({
      where: {
        phoneNumber,
        createdAt: { gte: oneHourAgo },
      },
    });

    if (recentRequests >= limitPerHour) {
      throw new BadRequestException({
        errorCode: ERROR_CODES.OTP_RATE_LIMIT,
        message: 'Too many OTP requests. Please wait before requesting again.',
      });
    }
  }

  /**
   * Clean expired OTP codes (run periodically)
   */
  async cleanExpired(): Promise<number> {
    const result = await this.prisma.otpCode.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          { usedAt: { not: null } },
        ],
      },
    });

    return result.count;
  }
}