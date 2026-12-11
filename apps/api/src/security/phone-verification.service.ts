/**
 * Job Express Bénin - Phone Verification Service
 * OTP-based phone verification with rate limiting and fraud prevention
 */

import { Injectable, Logger, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { VerificationLevel, OTPPurpose, Prisma } from '@prisma/client';

export interface PhoneVerificationConfig {
  otpLength: number;
  otpExpiryMinutes: number;
  maxAttempts: number;
  resendCooldownMinutes: number;
  dailyLimit: number;
  hourlyLimit: number;
}

export interface VerificationResult {
  success: boolean;
  message: string;
  verificationLevel?: VerificationLevel;
  requiresIdentityVerification?: boolean;
}

export interface PhoneVerificationStatus {
  isVerified: boolean;
  verificationLevel: VerificationLevel;
  phoneVerifiedAt?: Date;
  identityVerifiedAt?: Date;
  pendingVerification?: boolean;
}

@Injectable()
export class PhoneVerificationService {
  private readonly logger = new Logger(PhoneVerificationService.name);
  private readonly config: PhoneVerificationConfig;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.config = {
      otpLength: configService.get<number>('OTP_LENGTH') || 6,
      otpExpiryMinutes: configService.get<number>('OTP_EXPIRY_MINUTES') || 10,
      maxAttempts: configService.get<number>('OTP_MAX_ATTEMPTS') || 3,
      resendCooldownMinutes: configService.get<number>('OTP_RESEND_COOLDOWN_MINUTES') || 2,
      dailyLimit: configService.get<number>('OTP_DAILY_LIMIT') || 10,
      hourlyLimit: configService.get<number>('OTP_HOURLY_LIMIT') || 3,
    };
  }

  /**
   * Send OTP for phone verification
   */
  async sendOTP(phone: string, purpose: OTPPurpose, userId?: string): Promise<VerificationResult> {
    // Normalize phone number
    const normalizedPhone = this.normalizePhone(phone);

    // Check rate limits
    const rateLimitCheck = await this.checkRateLimits(normalizedPhone, purpose);
    if (!rateLimitCheck.allowed) {
      throw new BadRequestException(rateLimitCheck.message);
    }

    // Check if phone is already verified for this user (for registration)
    if (purpose === OTPPurpose.REGISTER && userId) {
      const existingUser = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { phone: true, isVerified: true },
      });

      if (existingUser?.phone === normalizedPhone && existingUser.isVerified) {
        throw new ConflictException('Phone number already verified');
      }
    }

    // Generate OTP
    const otp = this.generateOTP();
    const expiresAt = new Date(Date.now() + this.config.otpExpiryMinutes * 60 * 1000);

    // Store OTP in database
    await this.prisma.oTP.upsert({
      where: {
        phone_purpose: {
          phone: normalizedPhone,
          purpose,
        },
      },
      update: {
        code: otp,
        attempts: 0,
        expiresAt,
      },
      create: {
        phone: normalizedPhone,
        code: otp,
        purpose,
        expiresAt,
      },
    });

    // Send OTP via SMS (integrate with SMS provider)
    await this.sendSMS(normalizedPhone, otp, purpose);

    this.logger.log(`OTP sent for ${purpose} to ${this.maskPhone(normalizedPhone)}`);

    return {
      success: true,
      message: 'OTP sent successfully',
    };
  }

  /**
   * Verify OTP
   */
  async verifyOTP(phone: string, code: string, purpose: OTPPurpose, userId?: string): Promise<VerificationResult> {
    const normalizedPhone = this.normalizePhone(phone);

    // Find OTP record
    const otpRecord = await this.prisma.oTP.findUnique({
      where: {
        phone_purpose: {
          phone: normalizedPhone,
          purpose,
        },
      },
    });

    if (!otpRecord) {
      throw new BadRequestException('No OTP found for this phone and purpose');
    }

    // Check expiry
    if (otpRecord.expiresAt < new Date()) {
      await this.prisma.oTP.delete({
        where: { id: otpRecord.id },
      });
      throw new BadRequestException('OTP has expired');
    }

    // Check attempts
    if (otpRecord.attempts >= this.config.maxAttempts) {
      await this.prisma.oTP.delete({
        where: { id: otpRecord.id },
      });
      throw new BadRequestException('Too many failed attempts. Please request a new OTP.');
    }

    // Verify code
    const isValid = otpRecord.code === code;

    if (!isValid) {
      // Increment attempts
      await this.prisma.oTP.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP');
    }

    // OTP is valid - delete it
    await this.prisma.oTP.delete({
      where: { id: otpRecord.id },
    });

    // Update user verification status if needed
    if (userId) {
      await this.updateUserVerification(userId, normalizedPhone, purpose);
    }

    this.logger.log(`OTP verified for ${purpose} to ${this.maskPhone(normalizedPhone)}`);

    return {
      success: true,
      message: 'Phone verified successfully',
      verificationLevel: await this.getVerificationLevel(userId),
    };
  }

  /**
   * Get verification status for a user
   */
  async getVerificationStatus(userId: string): Promise<PhoneVerificationStatus> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        isVerified: true,
        verificationLevel: true,
        phoneVerifiedAt: true,
        identityVerifiedAt: true,
        phone: true,
      },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    return {
      isVerified: user.isVerified,
      verificationLevel: user.verificationLevel,
      phoneVerifiedAt: user.phoneVerifiedAt || undefined,
      identityVerifiedAt: user.identityVerifiedAt || undefined,
    };
  }

  /**
   * Start identity verification (KYC)
   */
  async startIdentityVerification(userId: string, documentType: string, documentNumber: string): Promise<VerificationResult> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { verificationLevel: true, phoneVerifiedAt: true },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (!user.phoneVerifiedAt) {
      throw new BadRequestException('Phone must be verified before identity verification');
    }

    if (user.verificationLevel === VerificationLevel.FULL) {
      throw new ConflictException('Identity already verified');
    }

    // Create KYC document record
    await this.prisma.kYCDocument.create({
      data: {
        userId,
        type: documentType as any,
        documentNumber,
        frontImage: '', // Will be updated when images uploaded
        backImage: '',
        selfieImage: '',
        status: 'PENDING',
      },
    });

    return {
      success: true,
      message: 'Identity verification started. Please upload document images.',
      verificationLevel: VerificationLevel.IDENTITY,
      requiresIdentityVerification: true,
    };
  }

  /**
   * Submit identity documents
   */
  async submitIdentityDocuments(
    userId: string,
    frontImage: string,
    backImage: string | undefined,
    selfieImage: string,
  ): Promise<VerificationResult> {
    const kycDoc = await this.prisma.kYCDocument.findFirst({
      where: { userId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });

    if (!kycDoc) {
      throw new BadRequestException('No pending identity verification found');
    }

    await this.prisma.kYCDocument.update({
      where: { id: kycDoc.id },
      data: {
        frontImage,
        backImage,
        selfieImage,
        status: 'PENDING', // Will be reviewed by admin or auto-verified
      },
    });

    // TODO: Integrate with identity verification service (e.g., Onfido, Veriff, or manual review)

    return {
      success: true,
      message: 'Documents submitted for review',
      verificationLevel: VerificationLevel.IDENTITY,
    };
  }

  /**
   * Complete identity verification (admin or auto)
   */
  async completeIdentityVerification(
    userId: string,
    approved: boolean,
    rejectionReason?: string,
  ): Promise<VerificationResult> {
    const kycDoc = await this.prisma.kYCDocument.findFirst({
      where: { userId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });

    if (!kycDoc) {
      throw new BadRequestException('No pending identity verification found');
    }

    await this.prisma.kYCDocument.update({
      where: { id: kycDoc.id },
      data: {
        status: approved ? 'APPROVED' : 'REJECTED',
        verifiedAt: new Date(),
        rejectionReason,
      },
    });

    if (approved) {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          verificationLevel: VerificationLevel.FULL,
          identityVerifiedAt: new Date(),
          isVerified: true,
        },
      });
    }

    return {
      success: approved,
      message: approved ? 'Identity verified successfully' : 'Identity verification rejected',
      verificationLevel: approved ? VerificationLevel.FULL : VerificationLevel.PHONE_VERIFIED,
    };
  }

  /**
   * Resend OTP
   */
  async resendOTP(phone: string, purpose: OTPPurpose): Promise<VerificationResult> {
    const normalizedPhone = this.normalizePhone(phone);

    // Check cooldown
    const otpRecord = await this.prisma.oTP.findUnique({
      where: {
        phone_purpose: {
          phone: normalizedPhone,
          purpose,
        },
      },
    });

    if (otpRecord) {
      const cooldownEnd = new Date(otpRecord.createdAt.getTime() + this.config.resendCooldownMinutes * 60 * 1000);
      if (cooldownEnd > new Date()) {
        const waitSeconds = Math.ceil((cooldownEnd.getTime() - Date.now()) / 1000);
        throw new BadRequestException(`Please wait ${waitSeconds} seconds before requesting a new OTP`);
      }
    }

    return this.sendOTP(normalizedPhone, purpose);
  }

  /**
   * Check rate limits for OTP requests
   */
  private async checkRateLimits(phone: string, purpose: OTPPurpose): Promise<{ allowed: boolean; message?: string }> {
    const now = new Date();
    const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Count recent OTPs for this phone
    const recentOTPs = await this.prisma.oTP.count({
      where: {
        phone,
        createdAt: { gte: dayAgo },
      },
    });

    if (recentOTPs >= this.config.dailyLimit) {
      return { allowed: false, message: 'Daily OTP limit exceeded. Please try again tomorrow.' };
    }

    const hourlyOTPs = await this.prisma.oTP.count({
      where: {
        phone,
        createdAt: { gte: hourAgo },
      },
    });

    if (hourlyOTPs >= this.config.hourlyLimit) {
      return { allowed: false, message: 'Hourly OTP limit exceeded. Please wait before requesting another.' };
    }

    // Check for same purpose in last minute
    const minuteAgo = new Date(now.getTime() - 60 * 1000);
    const recentSamePurpose = await this.prisma.oTP.findFirst({
      where: {
        phone,
        purpose,
        createdAt: { gte: minuteAgo },
      },
    });

    if (recentSamePurpose) {
      return { allowed: false, message: 'Please wait before requesting another OTP' };
    }

    return { allowed: true };
  }

  /**
   * Update user verification status after successful OTP
   */
  private async updateUserVerification(userId: string, phone: string, purpose: OTPPurpose): Promise<void> {
    if (purpose === OTPPurpose.VERIFY_PHONE || purpose === OTPPurpose.REGISTER) {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          phone,
          phoneVerifiedAt: new Date(),
          verificationLevel: VerificationLevel.PHONE_VERIFIED,
          isVerified: true,
        },
      });
    }
  }

  /**
   * Get user's current verification level
   */
  private async getVerificationLevel(userId?: string): Promise<VerificationLevel> {
    if (!userId) return VerificationLevel.NONE;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { verificationLevel: true },
    });

    return user?.verificationLevel || VerificationLevel.NONE;
  }

  /**
   * Generate secure OTP
   */
  private generateOTP(): string {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < this.config.otpLength; i++) {
      otp += digits[crypto.randomInt(0, digits.length)];
    }
    return otp;
  }

  /**
   * Normalize phone number to E.164 format for Benin
   */
  private normalizePhone(phone: string): string {
    // Remove all non-digits
    let digits = phone.replace(/\D/g, '');

    // Handle Benin numbers
    if (digits.startsWith('229')) {
      digits = '+' + digits;
    } else if (digits.startsWith('0')) {
      digits = '+229' + digits.substring(1);
    } else if (!digits.startsWith('+')) {
      digits = '+229' + digits;
    }

    return digits;
  }

  /**
   * Mask phone for logging
   */
  private maskPhone(phone: string): string {
    if (phone.length <= 4) return '****';
    return phone.slice(0, -4).replace(/\d/g, '*') + phone.slice(-4);
  }

  /**
   * Send SMS via provider (placeholder - integrate with actual SMS provider)
   */
  private async sendSMS(phone: string, otp: string, purpose: OTPPurpose): Promise<void> {
    const messages: Record<OTPPurpose, string> = {
      [OTPPurpose.REGISTER]: `Your Job Express Bénin registration code: ${otp}. Valid for ${this.config.otpExpiryMinutes} minutes.`,
      [OTPPurpose.LOGIN]: `Your Job Express Bénin login code: ${otp}. Valid for ${this.config.otpExpiryMinutes} minutes.`,
      [OTPPurpose.RESET_PASSWORD]: `Your Job Express Bénin password reset code: ${otp}. Valid for ${this.config.otpExpiryMinutes} minutes.`,
      [OTPPurpose.VERIFY_PHONE]: `Your Job Express Bénin verification code: ${otp}. Valid for ${this.config.otpExpiryMinutes} minutes.`,
    };

    // TODO: Integrate with SMS provider (Twilio, Africa's Talking, etc.)
    this.logger.log(`[SMS] To: ${this.maskPhone(phone)} - ${messages[purpose]}`);

    // Example integration:
    // await this.smsProvider.send({
    //   to: phone,
    //   body: messages[purpose],
    // });
  }
}

/**
 * Phone verification guard for protecting endpoints
 */
import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const REQUIRED_VERIFICATION_LEVEL = 'required_verification_level';

export function RequireVerificationLevel(level: VerificationLevel) {
  return (target: Object, propertyKey: string | symbol, descriptor: TypedPropertyDescriptor<any>) => {
    Reflect.defineMetadata(REQUIRED_VERIFICATION_LEVEL, level, descriptor.value);
    return descriptor;
  };
}

@Injectable()
export class VerificationLevelGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private phoneVerification: PhoneVerificationService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredLevel = this.reflector.get<VerificationLevel>(
      REQUIRED_VERIFICATION_LEVEL,
      context.getHandler(),
    );

    if (!requiredLevel) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    const status = await this.phoneVerification.getVerificationStatus(user.id);

    const levels: VerificationLevel[] = [
      VerificationLevel.NONE,
      VerificationLevel.PHONE_VERIFIED,
      VerificationLevel.IDENTITY,
      VerificationLevel.SKILLS,
      VerificationLevel.FULL,
    ];

    const userLevelIndex = levels.indexOf(status.verificationLevel);
    const requiredLevelIndex = levels.indexOf(requiredLevel);

    if (userLevelIndex < requiredLevelIndex) {
      throw new ForbiddenException(
        `This action requires ${requiredLevel} verification level. Current: ${status.verificationLevel}`
      );
    }

    return true;
  }
}