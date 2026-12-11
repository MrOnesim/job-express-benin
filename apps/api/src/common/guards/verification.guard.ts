/**
 * Job Express Bénin - Verification Guard
 * Enforce minimum verification level for route access
 */

import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { VerificationLevel } from '@prisma/client';

export const VERIFICATION_KEY = 'verificationLevel';
export const RequireVerification = (level: VerificationLevel) =>
  SetMetadata(VERIFICATION_KEY, level);

import { SetMetadata } from '@nestjs/common';

@Injectable()
export class VerificationGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredLevel = this.reflector.getAllAndOverride<VerificationLevel>(VERIFICATION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredLevel) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    const userLevel = user.verificationLevel as VerificationLevel;
    const levels: VerificationLevel[] = [
      VerificationLevel.NONE,
      VerificationLevel.PHONE_VERIFIED,
      VerificationLevel.IDENTITY_VERIFIED,
      VerificationLevel.PROFESSIONAL_VERIFIED,
    ];

    const userLevelIndex = levels.indexOf(userLevel);
    const requiredLevelIndex = levels.indexOf(requiredLevel);

    if (userLevelIndex < requiredLevelIndex) {
      throw new ForbiddenException(
        `This action requires ${requiredLevel} verification level`
      );
    }

    return true;
  }
}