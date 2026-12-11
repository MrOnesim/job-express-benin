/**
 * Job Express Bénin - Users Service
 * User management logic
 */

import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserRole, UserStatus, VerificationLevel } from '@prisma/client';
import { ERROR_CODES } from '@job-express/shared';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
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
        dateOfBirth: true,
        gender: true,
        isAvailable: true,
        availabilityStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException({
        errorCode: ERROR_CODES.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    return user;
  }

  async findByPhone(phoneNumber: string) {
    return this.prisma.user.findUnique({
      where: { phoneNumber },
    });
  }

  async updateProfile(userId: string, data: {
    firstName?: string;
    lastName?: string;
    email?: string;
    dateOfBirth?: Date;
    gender?: string;
    profilePhotoUrl?: string;
  }) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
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
        dateOfBirth: true,
        gender: true,
        isAvailable: true,
        availabilityStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async updateAvailability(userId: string, isAvailable: boolean, status?: 'AVAILABLE' | 'BUSY' | 'OFFLINE') {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        isAvailable,
        availabilityStatus: status || (isAvailable ? 'AVAILABLE' : 'OFFLINE'),
      },
    });
  }

  async updateFCMToken(userId: string, token: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken: token },
    });
  }

  async updateVerificationLevel(userId: string, level: VerificationLevel) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { verificationLevel: level },
    });
  }

  async suspendUser(adminId: string, userId: string, reason: string) {
    if (adminId === userId) {
      throw new ForbiddenException('Cannot suspend yourself');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { status: UserStatus.SUSPENDED },
    });

    // Log audit
    await this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action: 'SUSPEND_USER',
        entityType: 'User',
        entityId: userId,
        newData: { status: UserStatus.SUSPENDED, reason },
      },
    });
  }

  async banUser(adminId: string, userId: string, reason: string) {
    if (adminId === userId) {
      throw new ForbiddenException('Cannot ban yourself');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { status: UserStatus.BANNED },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action: 'BAN_USER',
        entityType: 'User',
        entityId: userId,
        newData: { status: UserStatus.BANNED, reason },
      },
    });
  }

  async activateUser(adminId: string, userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { status: UserStatus.ACTIVE },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action: 'ACTIVATE_USER',
        entityType: 'User',
        entityId: userId,
        newData: { status: UserStatus.ACTIVE },
      },
    });
  }
}