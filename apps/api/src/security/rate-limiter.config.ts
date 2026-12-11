/**
 * Job Express Bénin - Rate Limiter Configuration
 * Per-endpoint rate limiting configurations
 */

import { ThrottlerModuleOptions, ThrottlerOptionsFactory } from '@nestjs/throttler';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface RateLimitConfig {
  ttl: number; // Time window in milliseconds
  limit: number; // Max requests per window
  blockDuration?: number; // Block duration in milliseconds (optional)
}

export const RATE_LIMIT_CONFIGS: Record<string, RateLimitConfig> = {
  // Auth endpoints - strict limits
  'auth:register': { ttl: 60 * 60 * 1000, limit: 5, blockDuration: 60 * 60 * 1000 }, // 5 per hour
  'auth:login': { ttl: 15 * 60 * 1000, limit: 10, blockDuration: 30 * 60 * 1000 }, // 10 per 15 min
  'auth:refresh': { ttl: 60 * 60 * 1000, limit: 20, blockDuration: 60 * 60 * 1000 }, // 20 per hour
  'auth:forgot-password': { ttl: 60 * 60 * 1000, limit: 3, blockDuration: 60 * 60 * 1000 }, // 3 per hour
  'auth:reset-password': { ttl: 60 * 60 * 1000, limit: 5, blockDuration: 60 * 60 * 1000 }, // 5 per hour
  'auth:verify-email': { ttl: 60 * 60 * 1000, limit: 10, blockDuration: 60 * 60 * 1000 }, // 10 per hour
  'auth:send-otp': { ttl: 5 * 60 * 1000, limit: 3, blockDuration: 15 * 60 * 1000 }, // 3 per 5 min
  'auth:verify-otp': { ttl: 5 * 60 * 1000, limit: 5, blockDuration: 15 * 60 * 1000 }, // 5 per 5 min

  // Payment endpoints - very strict
  'payment:create': { ttl: 60 * 60 * 1000, limit: 10, blockDuration: 60 * 60 * 1000 }, // 10 per hour
  'payment:webhook': { ttl: 60 * 1000, limit: 100, blockDuration: 60 * 1000 }, // 100 per minute
  'payment:withdrawal': { ttl: 60 * 60 * 1000, limit: 5, blockDuration: 60 * 60 * 1000 }, // 5 per hour

  // Job posting - moderate limits
  'jobs:create': { ttl: 60 * 60 * 1000, limit: 20, blockDuration: 60 * 60 * 1000 }, // 20 per hour
  'jobs:update': { ttl: 60 * 60 * 1000, limit: 50, blockDuration: 60 * 60 * 1000 }, // 50 per hour
  'jobs:publish': { ttl: 60 * 60 * 1000, limit: 30, blockDuration: 60 * 60 * 1000 }, // 30 per hour
  'jobs:feature': { ttl: 60 * 60 * 1000, limit: 10, blockDuration: 60 * 60 * 1000 }, // 10 per hour

  // Job applications - moderate limits
  'applications:create': { ttl: 60 * 60 * 1000, limit: 30, blockDuration: 60 * 60 * 1000 }, // 30 per hour
  'applications:update': { ttl: 60 * 60 * 1000, limit: 50, blockDuration: 60 * 60 * 1000 }, // 50 per hour

  // Messaging - higher limits for active users
  'conversations:create': { ttl: 60 * 60 * 1000, limit: 50, blockDuration: 60 * 60 * 1000 }, // 50 per hour
  'messages:send': { ttl: 60 * 1000, limit: 30, blockDuration: 5 * 60 * 1000 }, // 30 per minute
  'messages:read': { ttl: 60 * 1000, limit: 100, blockDuration: 60 * 1000 }, // 100 per minute

  // Profile operations
  'profile:update': { ttl: 60 * 60 * 1000, limit: 20, blockDuration: 60 * 60 * 1000 }, // 20 per hour
  'profile:avatar-upload': { ttl: 60 * 60 * 1000, limit: 5, blockDuration: 60 * 60 * 1000 }, // 5 per hour

  // Search and listings - generous limits
  'jobs:search': { ttl: 60 * 1000, limit: 60, blockDuration: 60 * 1000 }, // 60 per minute
  'jobs:list': { ttl: 60 * 1000, limit: 100, blockDuration: 60 * 1000 }, // 100 per minute
  'candidates:search': { ttl: 60 * 1000, limit: 60, blockDuration: 60 * 1000 }, // 60 per minute

  // File uploads - strict
  'files:upload': { ttl: 60 * 60 * 1000, limit: 20, blockDuration: 60 * 60 * 1000 }, // 20 per hour
  'files:download': { ttl: 60 * 60 * 1000, limit: 100, blockDuration: 60 * 60 * 1000 }, // 100 per hour

  // Admin operations - higher limits for admins
  'admin:users': { ttl: 60 * 1000, limit: 100, blockDuration: 60 * 1000 }, // 100 per minute
  'admin:jobs': { ttl: 60 * 1000, limit: 100, blockDuration: 60 * 1000 }, // 100 per minute
  'admin:stats': { ttl: 60 * 1000, limit: 30, blockDuration: 60 * 1000 }, // 30 per minute

  // Default fallback
  'default': { ttl: 60 * 1000, limit: 100, blockDuration: 60 * 1000 }, // 100 per minute
};

@Injectable()
export class RateLimiterConfigService implements ThrottlerOptionsFactory {
  constructor(private configService: ConfigService) {}

  createThrottlerOptions(): ThrottlerModuleOptions {
    const globalTtl = this.configService.get<number>('THROTTLE_TTL') || 60000;
    const globalLimit = this.configService.get<number>('THROTTLE_LIMIT') || 100;

    return {
      throttlers: [
        {
          ttl: globalTtl,
          limit: globalLimit,
        },
      ],
    };
  }

  getRateLimitConfig(key: string): RateLimitConfig {
    return RATE_LIMIT_CONFIGS[key] || RATE_LIMIT_CONFIGS['default'];
  }

  getAllConfigs(): Record<string, RateLimitConfig> {
    return RATE_LIMIT_CONFIGS;
  }
}

/**
 * Decorator for applying custom rate limits to specific endpoints
 */
export const RATE_LIMIT_KEY = 'rate_limit_key';

export interface RateLimitOptions {
  key: string;
  ttl?: number;
  limit?: number;
  blockDuration?: number;
}

export function RateLimit(options: RateLimitOptions) {
  return (target: Object, propertyKey: string, descriptor: TypedPropertyDescriptor<any>) => {
    Reflect.defineMetadata(RATE_LIMIT_KEY, options, descriptor.value);
    return descriptor;
  };
}

/**
 * Custom throttler guard that supports per-endpoint rate limits
 */
import { ThrottlerGuard, ThrottlerRequest } from '@nestjs/throttler';
import { ExecutionContext, Injectable, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  private readonly logger = new Logger(CustomThrottlerGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly rateLimiterConfig: RateLimiterConfigService,
  ) {
    super();
  }

  protected async getTracker(req: ThrottlerRequest): Promise<string> {
    // Use user ID if authenticated, otherwise IP
    if (req.user && typeof req.user === 'object' && 'id' in req.user) {
      return `user:${req.user.id}`;
    }
    return `ip:${req.ip}`;
  }

  protected async getRateLimitOptions(
    context: ExecutionContext,
  ): Promise<{ ttl: number; limit: number } | undefined> {
    const handler = context.getHandler();
    const rateLimitOptions = this.reflector.get<RateLimitOptions>(
      RATE_LIMIT_KEY,
      handler,
    );

    if (rateLimitOptions) {
      const config = this.rateLimiterConfig.getRateLimitConfig(rateLimitOptions.key);
      return {
        ttl: rateLimitOptions.ttl || config.ttl,
        limit: rateLimitOptions.limit || config.limit,
      };
    }

    return undefined; // Use global defaults
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const handler = context.getHandler();
    const rateLimitOptions = this.reflector.get<RateLimitOptions>(
      RATE_LIMIT_KEY,
      handler,
    );

    if (rateLimitOptions) {
      this.logger.debug(
        `Rate limit check: ${rateLimitOptions.key} for ${request.method} ${request.url}`,
      );
    }

    return super.canActivate(context);
  }
}