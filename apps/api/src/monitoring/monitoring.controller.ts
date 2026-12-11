/**
 * Job Express Bénin - Monitoring Controller
 * Exposes health checks and Prometheus metrics endpoints
 */

import { Controller, Get, Res, HttpCode, HttpStatus } from '@nestjs/common'
import { Response } from 'express'
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { HealthService } from './health.service'
import { MetricsService } from './metrics.service'

@ApiTags('Monitoring')
@Controller('monitoring')
export class MonitoringController {
  constructor(
    private readonly healthService: HealthService,
    private readonly metricsService: MetricsService,
  ) {}

  @Get('health')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Full health check with all dependencies' })
  @ApiResponse({ status: 200, description: 'Health check result' })
  @ApiResponse({ status: 503, description: 'Service unavailable' })
  async getHealth(@Res() res: Response) {
    const health = await this.healthService.getFullHealth()

    const statusCode = health.status === 'ok'
      ? HttpStatus.OK
      : health.status === 'degraded'
        ? HttpStatus.OK
        : HttpStatus.SERVICE_UNAVAILABLE

    return res.status(statusCode).json(health)
  }

  @Get('health/live')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Liveness probe - basic process health' })
  @ApiResponse({ status: 200, description: 'Service is alive' })
  async getLiveness(@Res() res: Response) {
    const liveness = await this.healthService.getLiveness()
    return res.json(liveness)
  }

  @Get('health/ready')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Readiness probe - service ready to serve traffic' })
  @ApiResponse({ status: 200, description: 'Service is ready' })
  @ApiResponse({ status: 503, description: 'Service not ready' })
  async getReadiness(@Res() res: Response) {
    const readiness = await this.healthService.getReadiness()

    const statusCode = readiness.ready
      ? HttpStatus.OK
      : HttpStatus.SERVICE_UNAVAILABLE

    return res.status(statusCode).json(readiness)
  }

  @Get('metrics')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Prometheus metrics endpoint' })
  @ApiResponse({ status: 200, description: 'Prometheus metrics' })
  async getMetrics(@Res() res: Response) {
    try {
      const metrics = await this.metricsService.getMetrics()
      res.set('Content-Type', this.metricsService.getContentType())
      return res.send(metrics)
    } catch (error) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        error: 'Failed to generate metrics',
        message: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }

  @Get('info')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Application info and version' })
  @ApiResponse({ status: 200, description: 'Application information' })
  async getInfo() {
    return {
      name: 'Job Express Bénin API',
      version: process.env.APP_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      node_version: process.version,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    }
  }
}