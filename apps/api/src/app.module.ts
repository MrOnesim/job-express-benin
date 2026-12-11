import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { ThrottlerModule } from '@nestjs/throttler'
import { APP_GUARD } from '@nestjs/core'
import { PrismaModule } from './prisma/prisma.module'
import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { JobsModule } from './jobs/jobs.module'
import { ApplicationsModule } from './applications/applications.module'
import { ConversationsModule } from './conversations/conversations.module'
import { TransactionsModule } from './transactions/transactions.module'
import { RatingsModule } from './ratings/ratings.module'
import { NotificationsModule } from './notifications/notifications.module'
import { CategoriesModule } from './categories/categories.module'
import { SkillsModule } from './skills/skills.module'
import { AdminModule } from './admin/admin.module'
import { HealthModule } from './health/health.module'
import { SavedJobsModule } from './saved-jobs/saved-jobs.module'
import { CandidateProfilesModule } from './candidate-profiles/candidate-profiles.module'
import { CompanyProfilesModule } from './company-profiles/company-profiles.module'
import { PaymentsModule } from './modules/payments/payments.module'
import { DisputesModule } from './modules/disputes/disputes.module'
import { ClientsModule } from './modules/clients/clients.module'
import { WorkersModule } from './modules/workers/workers.module'
import { SecurityModule, CustomThrottlerGuard } from './security'
import { MonitoringModule } from './monitoring/monitoring.module'
import { configuration } from './config/configuration'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: ['.env.local', '.env'],
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get<number>('THROTTLE_TTL') || 60000,
            limit: config.get<number>('THROTTLE_LIMIT') || 100,
          },
        ],
      }),
      inject: [ConfigService],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    JobsModule,
    ApplicationsModule,
    ConversationsModule,
    TransactionsModule,
    RatingsModule,
    NotificationsModule,
    CategoriesModule,
    SkillsModule,
    AdminModule,
    HealthModule,
    SavedJobsModule,
    CandidateProfilesModule,
    CompanyProfilesModule,
    PaymentsModule,
    DisputesModule,
    ClientsModule,
    WorkersModule,
    SecurityModule,
    MonitoringModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: CustomThrottlerGuard,
    },
  ],
})
export class AppModule {}