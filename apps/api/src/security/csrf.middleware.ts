/**
 * Job Express Bénin - CSRF Protection Middleware
 * Implements CSRF protection using double-submit cookie pattern
 */

import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';

export interface CSRFConfig {
  cookieName: string;
  headerName: string;
  cookieOptions: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'strict' | 'lax' | 'none';
    maxAge: number;
    path: string;
  };
  ignoredMethods: string[];
  ignoredPaths: string[];
}

@Injectable()
export class CSRFMiddleware implements NestMiddleware {
  private readonly logger = new Logger(CSRFMiddleware.name);
  private readonly config: CSRFConfig;

  constructor(private configService: ConfigService) {
    const isProduction = configService.get('NODE_ENV') === 'production';

    this.config = {
      cookieName: 'csrf_token',
      headerName: 'x-csrf-token',
      cookieOptions: {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'strict' : 'lax',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        path: '/',
      },
      ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
      ignoredPaths: [
        '/api/auth/login',
        '/api/auth/register',
        '/api/auth/refresh',
        '/api/auth/forgot-password',
        '/api/auth/reset-password',
        '/api/auth/verify-email',
        '/api/auth/send-otp',
        '/api/auth/verify-otp',
        '/api/webhooks/flutterwave',
        '/api/webhooks/stripe',
        '/api/health',
        '/api/docs',
        '/api/docs-json',
      ],
    };
  }

  use(req: Request, res: Response, next: NextFunction): void {
    // Skip CSRF for ignored methods
    if (this.config.ignoredMethods.includes(req.method)) {
      return next();
    }

    // Skip CSRF for ignored paths
    if (this.isIgnoredPath(req.path)) {
      return next();
    }

    // Skip CSRF for API calls with valid JWT (stateless APIs)
    // But we still validate for state-changing operations from browser
    const authHeader = req.headers.authorization;
    const isApiCall = authHeader?.startsWith('Bearer ');

    // For API calls with JWT, we use SameSite cookies as primary protection
    // Additional CSRF token is required for form submissions and browser-based calls
    if (isApiCall && !this.isBrowserRequest(req)) {
      return next();
    }

    // Get CSRF token from cookie
    const csrfCookie = req.cookies[this.config.cookieName];

    // Get CSRF token from header or body
    const csrfHeader = req.headers[this.config.headerName] as string;
    const csrfBody = req.body?.csrf_token || req.body?._csrf;
    const csrfToken = csrfHeader || csrfBody;

    // Generate new token if not present
    if (!csrfCookie) {
      const newToken = this.generateToken();
      this.setCSRFCookie(res, newToken);
      this.logger.debug(`Generated new CSRF token for ${req.ip}`);
      return next();
    }

    // Validate token
    if (!csrfToken || !this.validateToken(csrfCookie, csrfToken)) {
      this.logger.warn(`CSRF validation failed for ${req.method} ${req.path} from ${req.ip}`);

      return res.status(403).json({
        success: false,
        statusCode: 403,
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method,
        message: 'CSRF token invalid or missing',
        errorCode: 'CSRF_TOKEN_INVALID',
      });
    }

    // Token valid - rotate token for next request (optional, adds security)
    const newToken = this.generateToken();
    this.setCSRFCookie(res, newToken);

    next();
  }

  private isIgnoredPath(path: string): boolean {
    return this.config.ignoredPaths.some(ignoredPath => {
      if (ignoredPath.endsWith('*')) {
        return path.startsWith(ignoredPath.slice(0, -1));
      }
      return path === ignoredPath || path.startsWith(ignoredPath + '/');
    });
  }

  private isBrowserRequest(req: Request): boolean {
    const userAgent = req.headers['user-agent'] || '';
    const accept = req.headers.accept || '';

    // Check if it's likely a browser request
    const isBrowser =
      userAgent.includes('Mozilla') ||
      accept.includes('text/html') ||
      req.headers['sec-fetch-site'] !== undefined;

    return isBrowser;
  }

  private generateToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private validateToken(cookieToken: string, requestToken: string): boolean {
    // Constant-time comparison to prevent timing attacks
    if (cookieToken.length !== requestToken.length) {
      return false;
    }

    return crypto.timingSafeEqual(
      Buffer.from(cookieToken),
      Buffer.from(requestToken)
    );
  }

  private setCSRFCookie(res: Response, token: string): void {
    res.cookie(this.config.cookieName, token, this.config.cookieOptions);
  }

  /**
   * Get CSRF token for client-side use
   */
  getToken(req: Request): string | undefined {
    return req.cookies[this.config.cookieName];
  }
}

/**
 * CSRF Token endpoint for SPA clients
 */
import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('api/csrf')
export class CSRFController {
  constructor(private csrfMiddleware: CSRFMiddleware) {}

  @Get('token')
  @UseGuards(JwtAuthGuard)
  getToken(@Req() req: Request, @Res() res: Response) {
    const token = this.csrfMiddleware.getToken(req);
    return res.json({ csrfToken: token });
  }
}