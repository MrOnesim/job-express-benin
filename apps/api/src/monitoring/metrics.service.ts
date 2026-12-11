/**
 * Job Express Bénin - Prometheus Metrics Service
 * Custom metrics for monitoring and alerting
 */

import { Injectable, OnModuleInit } from '@nestjs/common'
import { Counter, Gauge, Histogram, Registry, collectDefaultMetrics } from 'prom-client'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class MetricsService implements OnModuleInit {
  private readonly registry: Registry

  // HTTP metrics
  public readonly httpRequestsTotal: Counter<string>
  public readonly httpRequestDuration: Histogram<string>
  public readonly httpRequestSize: Histogram<string>
  public readonly httpResponseSize: Histogram<string>

  // Business metrics
  public readonly jobsCreated: Counter<string>
  public readonly jobsPublished: Counter<string>
  public readonly applicationsSubmitted: Counter<string>
  public readonly applicationsAccepted: Counter<string>
  public readonly applicationsRejected: Counter<string>
  public readonly userRegistrations: Counter<string>
  public readonly userLogins: Counter<string>
  public readonly paymentsInitiated: Counter<string>
  public readonly paymentsCompleted: Counter<string>
  public readonly paymentsFailed: Counter<string>
  public readonly messagesSent: Counter<string>

  // System metrics
  public readonly activeUsers: Gauge<string>
  public readonly dbConnections: Gauge<string>
  public readonly queueSize: Gauge<string>
  public readonly cacheHitRate: Gauge<string>

  // Security metrics
  public readonly rateLimitHits: Counter<string>
  public readonly authFailures: Counter<string>
  public readonly csrfFailures: Counter<string>
  public readonly suspiciousActivity: Counter<string>

  constructor(private readonly configService: ConfigService) {
    this.registry = new Registry()

    // Add default Node.js metrics
    collectDefaultMetrics({ register: this.registry, prefix: 'nodejs_' })

    // HTTP metrics
    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'path', 'status_code'],
      registers: [this.registry],
    })

    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'HTTP request duration in seconds',
      labelNames: ['method', 'path', 'status_code'],
      buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
      registers: [this.registry],
    })

    this.httpRequestSize = new Histogram({
      name: 'http_request_size_bytes',
      help: 'HTTP request size in bytes',
      labelNames: ['method', 'path'],
      buckets: [100, 1000, 10000, 100000, 1000000],
      registers: [this.registry],
    })

    this.httpResponseSize = new Histogram({
      name: 'http_response_size_bytes',
      help: 'HTTP response size in bytes',
      labelNames: ['method', 'path'],
      buckets: [100, 1000, 10000, 100000, 1000000],
      registers: [this.registry],
    })

    // Business metrics
    this.jobsCreated = new Counter({
      name: 'jobs_created_total',
      help: 'Total number of jobs created',
      labelNames: ['category', 'budget_type'],
      registers: [this.registry],
    })

    this.jobsPublished = new Counter({
      name: 'jobs_published_total',
      help: 'Total number of jobs published',
      labelNames: ['category', 'city'],
      registers: [this.registry],
    })

    this.applicationsSubmitted = new Counter({
      name: 'applications_submitted_total',
      help: 'Total number of applications submitted',
      labelNames: ['job_category'],
      registers: [this.registry],
    })

    this.applicationsAccepted = new Counter({
      name: 'applications_accepted_total',
      help: 'Total number of applications accepted',
      registers: [this.registry],
    })

    this.applicationsRejected = new Counter({
      name: 'applications_rejected_total',
      help: 'Total number of applications rejected',
      registers: [this.registry],
    })

    this.userRegistrations = new Counter({
      name: 'user_registrations_total',
      help: 'Total number of user registrations',
      labelNames: ['role'],
      registers: [this.registry],
    })

    this.userLogins = new Counter({
      name: 'user_logins_total',
      help: 'Total number of user logins',
      labelNames: ['role', 'method'],
      registers: [this.registry],
    })

    this.paymentsInitiated = new Counter({
      name: 'payments_initiated_total',
      help: 'Total number of payments initiated',
      labelNames: ['provider', 'currency'],
      registers: [this.registry],
    })

    this.paymentsCompleted = new Counter({
      name: 'payments_completed_total',
      help: 'Total number of payments completed',
      labelNames: ['provider', 'currency'],
      registers: [this.registry],
    })

    this.paymentsFailed = new Counter({
      name: 'payments_failed_total',
      help: 'Total number of payments failed',
      labelNames: ['provider', 'reason'],
      registers: [this.registry],
    })

    this.messagesSent = new Counter({
      name: 'messages_sent_total',
      help: 'Total number of messages sent',
      labelNames: ['type'],
      registers: [this.registry],
    })

    // System metrics
    this.activeUsers = new Gauge({
      name: 'active_users',
      help: 'Number of currently active users',
      labelNames: ['timeframe'],
      registers: [this.registry],
    })

    this.dbConnections = new Gauge({
      name: 'db_connections_active',
      help: 'Number of active database connections',
      registers: [this.registry],
    })

    this.queueSize = new Gauge({
      name: 'queue_size',
      help: 'Number of jobs in queue',
      labelNames: ['queue_name'],
      registers: [this.registry],
    })

    this.cacheHitRate = new Gauge({
      name: 'cache_hit_rate',
      help: 'Cache hit rate percentage',
      labelNames: ['cache_name'],
      registers: [this.registry],
    })

    // Security metrics
    this.rateLimitHits = new Counter({
      name: 'rate_limit_hits_total',
      help: 'Total number of rate limit hits',
      labelNames: ['endpoint', 'identifier_type'],
      registers: [this.registry],
    })

    this.authFailures = new Counter({
      name: 'auth_failures_total',
      help: 'Total number of authentication failures',
      labelNames: ['reason'],
      registers: [this.registry],
    })

    this.csrfFailures = new Counter({
      name: 'csrf_failures_total',
      help: 'Total number of CSRF failures',
      registers: [this.registry],
    })

    this.suspiciousActivity = new Counter({
      name: 'suspicious_activity_total',
      help: 'Total number of suspicious activities detected',
      labelNames: ['type', 'severity'],
      registers: [this.registry],
    })
  }

  onModuleInit() {
    // Metrics are ready
  }

  getRegistry(): Registry {
    return this.registry
  }

  getMetrics(): Promise<string> {
    return this.registry.metrics()
  }

  getContentType(): string {
    return this.registry.contentType
  }

  // Helper methods for incrementing metrics

  incrementHttpRequest(method: string, path: string, statusCode: number, durationMs: number, reqSize?: number, resSize?: number) {
    const labels = { method, path: this.normalizePath(path), status_code: statusCode.toString() }
    this.httpRequestsTotal.inc(labels)
    this.httpRequestDuration.observe(labels, durationMs / 1000)

    if (reqSize) {
      this.httpRequestSize.observe({ method, path: this.normalizePath(path) }, reqSize)
    }
    if (resSize) {
      this.httpResponseSize.observe({ method, path: this.normalizePath(path) }, resSize)
    }
  }

  incrementJobsCreated(category: string, budgetType: string) {
    this.jobsCreated.inc({ category, budget_type: budgetType })
  }

  incrementJobsPublished(category: string, city: string) {
    this.jobsPublished.inc({ category, city })
  }

  incrementApplicationsSubmitted(jobCategory: string) {
    this.applicationsSubmitted.inc({ job_category: jobCategory })
  }

  incrementApplicationsAccepted() {
    this.applicationsAccepted.inc()
  }

  incrementApplicationsRejected() {
    this.applicationsRejected.inc()
  }

  incrementUserRegistrations(role: string) {
    this.userRegistrations.inc({ role })
  }

  incrementUserLogins(role: string, method: string) {
    this.userLogins.inc({ role, method })
  }

  incrementPaymentsInitiated(provider: string, currency: string) {
    this.paymentsInitiated.inc({ provider, currency })
  }

  incrementPaymentsCompleted(provider: string, currency: string) {
    this.paymentsCompleted.inc({ provider, currency })
  }

  incrementPaymentsFailed(provider: string, reason: string) {
    this.paymentsFailed.inc({ provider, reason })
  }

  incrementMessagesSent(type: string) {
    this.messagesSent.inc({ type })
  }

  setActiveUsers(timeframe: string, count: number) {
    this.activeUsers.set({ timeframe }, count)
  }

  setDbConnections(count: number) {
    this.dbConnections.set(count)
  }

  setQueueSize(queueName: string, size: number) {
    this.queueSize.set({ queue_name: queueName }, size)
  }

  setCacheHitRate(cacheName: string, rate: number) {
    this.cacheHitRate.set({ cache_name: cacheName }, rate)
  }

  incrementRateLimitHits(endpoint: string, identifierType: string) {
    this.rateLimitHits.inc({ endpoint, identifier_type: identifierType })
  }

  incrementAuthFailures(reason: string) {
    this.authFailures.inc({ reason })
  }

  incrementCsrfFailures() {
    this.csrfFailures.inc()
  }

  incrementSuspiciousActivity(type: string, severity: string) {
    this.suspiciousActivity.inc({ type, severity })
  }

  private normalizePath(path: string): string {
    // Normalize paths to avoid high cardinality
    return path
      .replace(/\/[a-f0-9-]{36}/g, '/:id') // UUIDs
      .replace(/\/[a-f0-9]{24}/g, '/:id') // MongoDB IDs
      .replace(/\/\d+/g, '/:id') // Numeric IDs
      .replace(/\/[^/]+\.(jpg|png|pdf|doc|docx)/g, '/:file') // Files
  }
}