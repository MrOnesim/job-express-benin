/**
 * Job Express Bénin - Monitoring Module
 * Provides health checks, metrics, and error tracking
 */

import { Module, Global } from '@nestjs/common'
import { TerminusModule } from '@nestjs/terminus'
import { ConfigModule } from '@nestjs/config'
import { MonitoringController } from './monitoring.controller'
import { HealthService } from './health.service'
import { MetricsService } from './metrics.service'

@Global()
@Module({
  imports: [
    TerminusModule,
    ConfigModule,
  ],
  controllers: [MonitoringController],
  providers: [
    HealthService,
    MetricsService,
  ],
  exports: [
    HealthService,
    MetricsService,
  ],
})
export class MonitoringModule {}