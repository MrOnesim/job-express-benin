/**
 * Job Express Bénin - Enhanced Helmet Security Configuration
 * Comprehensive security headers with HSTS, CSP, and other protections
 */

import { NestFactory } from '@nestjs/core';
import helmet, { HelmetOptions } from 'helmet';
import { ConfigService } from '@nestjs/config';
import rateLimit from 'express-rate-limit';

export interface SecurityHeadersConfig {
  hsts: {
    maxAge: number;
    includeSubDomains: boolean;
    preload: boolean;
  };
  csp: {
    directives: helmet.ContentSecurityPolicyDirectives;
  };
  referrerPolicy: helmet.ReferrerPolicyOptions;
  permissionsPolicy: helmet.PermissionsPolicyOptions;
  crossOriginEmbedderPolicy: boolean;
  crossOriginOpenerPolicy: helmet.CrossOriginOpenerPolicyOptions;
  crossOriginResourcePolicy: helmet.CrossOriginResourcePolicyOptions;
  dnsPrefetchControl: boolean;
  expectCt: helmet.ExpectCtOptions;
  frameguard: helmet.FrameguardOptions;
  hidePoweredBy: boolean;
  ieNoOpen: boolean;
  noSniff: boolean;
  originAgentCluster: boolean;
  permittedCrossDomainPolicies: helmet.PermittedCrossDomainPoliciesOptions;
  xssFilter: boolean;
}

export function createSecurityConfig(configService: ConfigService): HelmetOptions {
  const isProduction = configService.get('NODE_ENV') === 'production';
  const frontendUrl = configService.get('FRONTEND_URL') || 'http://localhost:3000';
  const adminUrl = configService.get('ADMIN_URL') || 'http://localhost:3001';
  const apiUrl = configService.get('API_URL') || 'http://localhost:4000';

  const cspDirectives: helmet.ContentSecurityPolicyDirectives = {
    defaultSrc: ["'self'"],
    // Scripts - allow self and inline for development, restrict in production
    scriptSrc: isProduction
      ? ["'self'"]
      : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
    // Styles - allow self and inline for Tailwind/emotion
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    // Fonts
    fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
    // Images - allow self, data URIs, and HTTPS
    imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
    // Media
    mediaSrc: ["'self'", 'https:'],
    // Connections - API, WebSocket, and payment providers
    connectSrc: [
      "'self'",
      frontendUrl,
      adminUrl,
      apiUrl,
      'wss:',
      'ws:',
      'https://api.flutterwave.com',
      'https://api.stripe.com',
      'https://*.sentry.io',
      'https://*.vercel-insights.com',
    ],
    // Frames - only self for embedding
    frameSrc: ["'self'"],
    // Objects - none
    objectSrc: ["'none'"],
    // Base URI
    baseUri: ["'self'"],
    // Form actions - only self
    formAction: ["'self'"],
    // Frame ancestors - only self
    frameAncestors: ["'self'"],
    // Block all mixed content
    blockAllMixedContent: isProduction,
    // Upgrade insecure requests in production
    upgradeInsecureRequests: isProduction,
    // Report URI for CSP violations (configure in production)
    // reportUri: isProduction ? '/api/csp-report' : undefined,
  };

  return {
    // HSTS - HTTP Strict Transport Security
    hsts: {
      maxAge: isProduction ? 31536000 : 0, // 1 year in production, 0 in dev
      includeSubDomains: isProduction,
      preload: isProduction,
    },

    // Content Security Policy
    contentSecurityPolicy: {
      directives: cspDirectives,
      reportOnly: !isProduction, // Report only in development
    },

    // Referrer Policy
    referrerPolicy: {
      policy: 'strict-origin-when-cross-origin',
    },

    // Permissions Policy (Feature Policy)
    permissionsPolicy: {
      features: {
        accelerometer: ["'none'"],
        camera: ["'none'"],
        geolocation: ["'self'"],
        gyroscope: ["'none'"],
        magnetometer: ["'none'"],
        microphone: ["'none'"],
        payment: ["'self'", 'https://api.flutterwave.com', 'https://api.stripe.com'],
        usb: ["'none'"],
        'xr-spatial-tracking': ["'none'"],
        'fullscreen': ["'self'"],
        'picture-in-picture': ["'none'"],
      },
    },

    // Cross-Origin Embedder Policy
    crossOriginEmbedderPolicy: isProduction ? { policy: 'require-corp' } : false,

    // Cross-Origin Opener Policy
    crossOriginOpenerPolicy: { policy: 'same-origin' },

    // Cross-Origin Resource Policy
    crossOriginResourcePolicy: { policy: 'same-site' },

    // DNS Prefetch Control
    dnsPrefetchControl: { allow: false },

    // Expect-CT
    expectCt: {
      maxAge: 86400, // 24 hours
      enforce: isProduction,
      reportUri: isProduction ? '/api/expect-ct-report' : undefined,
    },

    // Frameguard - prevent clickjacking
    frameguard: { action: 'deny' },

    // Hide X-Powered-By
    hidePoweredBy: true,

    // IE No Open
    ieNoOpen: true,

    // No Sniff
    noSniff: true,

    // Origin Agent Cluster
    originAgentCluster: true,

    // Permitted Cross Domain Policies
    permittedCrossDomainPolicies: { permittedPolicies: 'none' },

    // XSS Filter (legacy but still useful)
    xssFilter: true,
  };
}

/**
 * Additional rate limiting for specific sensitive endpoints
 */
export function createSensitiveEndpointRateLimiters(configService: ConfigService) {
  const isProduction = configService.get('NODE_ENV') === 'production';

  return {
    // Auth endpoints
    authLimiter: rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: isProduction ? 10 : 100, // 10 requests per window in production
      message: {
        success: false,
        statusCode: 429,
        message: 'Too many authentication attempts, please try again later',
        errorCode: 'AUTH_RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `auth:${req.ip}`,
      skipSuccessfulRequests: false,
      skipFailedRequests: false,
    }),

    // Password reset
    passwordResetLimiter: rateLimit({
      windowMs: 60 * 60 * 1000, // 1 hour
      max: isProduction ? 3 : 10,
      message: {
        success: false,
        statusCode: 429,
        message: 'Too many password reset requests, please try again later',
        errorCode: 'PASSWORD_RESET_RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `pwd_reset:${req.body?.email || req.ip}`,
    }),

    // OTP endpoints
    otpLimiter: rateLimit({
      windowMs: 5 * 60 * 1000, // 5 minutes
      max: isProduction ? 3 : 10,
      message: {
        success: false,
        statusCode: 429,
        message: 'Too many OTP requests, please try again later',
        errorCode: 'OTP_RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `otp:${req.body?.phone || req.ip}`,
    }),

    // Payment endpoints
    paymentLimiter: rateLimit({
      windowMs: 60 * 60 * 1000, // 1 hour
      max: isProduction ? 10 : 50,
      message: {
        success: false,
        statusCode: 429,
        message: 'Too many payment requests, please try again later',
        errorCode: 'PAYMENT_RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `payment:${req.user?.id || req.ip}`,
    }),

    // Job posting
    jobPostingLimiter: rateLimit({
      windowMs: 60 * 60 * 1000, // 1 hour
      max: isProduction ? 20 : 100,
      message: {
        success: false,
        statusCode: 429,
        message: 'Too many job postings, please try again later',
        errorCode: 'JOB_POSTING_RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `job_post:${req.user?.id || req.ip}`,
    }),

    // File upload
    fileUploadLimiter: rateLimit({
      windowMs: 60 * 60 * 1000, // 1 hour
      max: isProduction ? 20 : 50,
      message: {
        success: false,
        statusCode: 429,
        message: 'Too many file uploads, please try again later',
        errorCode: 'FILE_UPLOAD_RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `upload:${req.user?.id || req.ip}`,
    }),

    // Messaging
    messagingLimiter: rateLimit({
      windowMs: 60 * 1000, // 1 minute
      max: isProduction ? 30 : 100,
      message: {
        success: false,
        statusCode: 429,
        message: 'Too many messages, please slow down',
        errorCode: 'MESSAGING_RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `msg:${req.user?.id || req.ip}`,
    }),

    // Search
    searchLimiter: rateLimit({
      windowMs: 60 * 1000, // 1 minute
      max: isProduction ? 60 : 200,
      message: {
        success: false,
        statusCode: 429,
        message: 'Too many search requests, please try again later',
        errorCode: 'SEARCH_RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `search:${req.ip}`,
    }),
  };
}

/**
 * Apply security middleware to the NestJS application
 */
export async function applySecurityMiddleware(app: ReturnType<typeof NestFactory.create>) {
  const configService = app.get(ConfigService);

  // Apply Helmet with enhanced configuration
  app.use(helmet(createSecurityConfig(configService)));

  // Apply sensitive endpoint rate limiters
  const limiters = createSensitiveEndpointRateLimiters(configService);

  // These would be applied to specific routes in the controllers
  // For now, we export them for use in route configuration

  return { limiters };
}

export { createSecurityConfig as helmetConfig };