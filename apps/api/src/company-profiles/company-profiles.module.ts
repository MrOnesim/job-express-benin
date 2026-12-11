import { Module } from '@nestjs/common'
import { CompanyProfilesController } from './company-profiles.controller'
import { CompanyProfilesService } from './company-profiles.service'
import { PrismaModule } from '../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [CompanyProfilesController],
  providers: [CompanyProfilesService],
  exports: [CompanyProfilesService],
})
export class CompanyProfilesModule {}