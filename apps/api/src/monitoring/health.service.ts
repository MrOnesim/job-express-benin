/**
 * Job Express Bénin - Health Check Service
 * Comprehensive health checks for Kubernetes and monitoring
 */

import { Injectable } from '@nestjs/common'
import { HealthIndicator, HealthIndicatorResult, HealthCheckError } from '@nestjs/terminus'
import { PrismaClient } from '@prisma/client'
import { ConfigService } from '@nestjs/config'

interface DependencyHealth {
  name: string
  status: 'up' | 'down' | 'degraded'
  latency?: number
  details?: Record<string, any>
  timestamp: string
}

@Injectable()
export class HealthService extends HealthIndicator {
  private readonly prisma: PrismaClient
  private readonly startTime: number

  constructor(private readonly configService: ConfigService) {
    super()
    this.prisma = new PrismaClient()
    this.startTime = Date.now()
  }

  async checkDatabase(): Promise<HealthIndicatorResult> {
    const start = Date.now()
    try {
      // Test database connection with a simple query
      await this.prisma.$queryRaw`SELECT 1`

      // Check connection pool status
      const poolStatus = await this.getPoolStatus()

      const latency = Date.now() - start

      return this.getStatus('database', true, {
        latency: `${latency}ms`,
        pool: poolStatus,
      })
    } catch (error) {
      throw new HealthCheckError(
        'Database check failed',
        this.getStatus('database', false, {
          error: error instanceof Error ? error.message : 'Unknown error',
          latency: `${Date.now() - start}ms`,
        })
      )
    }
  }

  async checkRedis(): Promise<HealthIndicatorResult> {
    const start = Date.now()
    try {
      // If Redis is configured, check connection
      const redisUrl = this.configService.get<string>('REDIS_URL')

      if (!redisUrl) {
        return this.getStatus('redis', true, {
          status: 'not_configured',
          latency: `${Date.now() - start}ms`,
        })
      }

      // Dynamic import to avoid dependency if not used
      const { createClient } = await import('redis')
      const client = createClient({ url: redisUrl })

      await client.connect()
      await client.ping()
      await client.quit()

      return this.getStatus('redis', true, {
        latency: `${Date.now() - start}ms`,
      })
    } catch (error) {
      return this.getStatus('redis', false, {
        error: error instanceof Error ? error.message : 'Unknown error',
        latency: `${Date.now() - start}ms`,
      })
    }
  }

  async checkExternalServices(): Promise<HealthIndicatorResult> {
    const services = [
      { name: 'flutterwave', url: 'https://api.flutterwave.com/v3/ping' },
      { name: 'stripe', url: 'https://api.stripe.com/v1/account' },
    ]

    const results: DependencyHealth[] = []
    let allHealthy = true

    for (const service of services) {
      const start = Date.now()
      try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 5000)

        const response = await fetch(service.url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'JobExpress-HealthCheck/1.0' },
        })

        clearTimeout(timeout)

        const latency = Date.now() - start
        const healthy = response.ok

        results.push({
          name: service.name,
          status: healthy ? 'up' : 'degraded',
          latency,
          details: { status: response.status },
          timestamp: new Date().toISOString(),
        })

        if (!healthy) allHealthy = false
      } catch (error) {
        results.push({
          name: service.name,
          status: 'down',
          latency: Date.now() - start,
          details: { error: error instanceof Error ? error.message : 'Unknown' },
          timestamp: new Date().toISOString(),
        })
        allHealthy = false
      }
    }

    return this.getStatus('external_services', allHealthy, { services: results })
  }

  async checkDiskSpace(): Promise<HealthIndicatorResult> {
    try {
      const { statfs } = await import('fs/promises')
      const stats = await statfs(process.cwd())

      const total = stats.blocks * stats.bsize
      const free = stats.bfree * stats.bsize
      const used = total - free
      const usagePercent = (used / total) * 100

      const healthy = usagePercent < 90

      return this.getStatus('disk', healthy, {
        total: `${(total / 1024 / 1024 / 1024).toFixed(2)} GB`,
        free: `${(free / 1024 / 1024 / 1024).toFixed(2)} GB`,
        used: `${(used / 1024 / 1024 / 1024).toFixed(2)} GB`,
        usage_percent: `${usagePercent.toFixed(2)}%`,
      })
    } catch (error) {
      return this.getStatus('disk', false, {
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }

  async checkMemory(): Promise<HealthIndicatorResult> {
    const usage = process.memoryUsage()
    const totalMemory = require('os').totalmem()
    const freeMemory = require('os').freemem()
    const usagePercent = ((totalMemory - freeMemory) / totalMemory) * 100

    const healthy = usagePercent < 90 && usage.heapUsed / usage.heapTotal < 0.9

    return this.getStatus('memory', healthy, {
      rss: `${(usage.rss / 1024 / 1024).toFixed(2)} MB`,
      heap_used: `${(usage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
      heap_total: `${(usage.heapTotal / 1024 / 1024).toFixed(2)} MB`,
      external: `${(usage.external / 1024 / 1024).toFixed(2)} MB`,
      system_usage_percent: `${usagePercent.toFixed(2)}%`,
      heap_usage_percent: `${((usage.heapUsed / usage.heapTotal) * 100).toFixed(2)}%`,
    })
  }

  async getFullHealth(): Promise<{
    status: 'ok' | 'degraded' | 'down'
    timestamp: string
    uptime: string
    version: string
    environment: string
    checks: Record<string, HealthIndicatorResult>
  }> {
    const checks = await Promise.allSettled([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkExternalServices(),
      this.checkDiskSpace(),
      this.checkMemory(),
    ])

    const results: Record<string, HealthIndicatorResult> = {}
    let overallStatus: 'ok' | 'degraded' | 'down' = 'ok'

    checks.forEach((check, index) => {
      const checkNames = ['database', 'redis', 'external_services', 'disk', 'memory']
      const name = checkNames[index]

      if (check.status === 'fulfilled') {
        results[name] = check.value
        if (check.value.status === 'down') {
          overallStatus = 'down'
        } else if (check.value.status === 'degraded' && overallStatus === 'ok') {
          overallStatus = 'degraded'
        }
      } else {
        results[name] = this.getStatus(name, false, {
          error: check.reason?.message || 'Check failed',
        })
        overallStatus = 'down'
      }
    })

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: this.formatUptime(Date.now() - this.startTime),
      version: this.configService.get<string>('APP_VERSION') || '1.0.0',
      environment: this.configService.get<string>('NODE_ENV') || 'development',
      checks: results,
    }
  }

  async getReadiness(): Promise<{
    ready: boolean
    checks: Record<string, boolean>
  }> {
    const dbHealth = await this.checkDatabase().catch(() => this.getStatus('database', false, {}))
    const redisHealth = await this.checkRedis().catch(() => this.getStatus('redis', false, {}))

    const ready = dbHealth.status === 'up' && redisHealth.status !== 'down'

    return {
      ready,
      checks: {
        database: dbHealth.status === 'up',
        redis: redisHealth.status !== 'down',
      },
    }
  }

  async getLiveness(): Promise<{
    alive: boolean
    uptime: string
  }> {
    return {
      alive: true,
      uptime: this.formatUptime(Date.now() - this.startTime),
    }
  }

  private async getPoolStatus(): Promise<Record<string, any>> {
    try {
      // Prisma doesn't expose pool stats directly, but we can query pg_stat_activity
      const result = await this.prisma.$queryRaw<{ count: bigint }[]>`
        SELECT count(*) FROM pg_stat_activity WHERE datname = current_database()
      `

      return {
        active_connections: Number(result[0]?.count || 0),
      }
    } catch {
      return { active_connections: 'unknown' }
    }
  }

  private formatUptime(ms: number): string {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`
    return `${seconds}s`
  }
}