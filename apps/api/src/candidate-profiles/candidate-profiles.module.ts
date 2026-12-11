import { Module } from '@nestjs/common'
import { CandidateProfilesController } from './candidate-profiles.controller'
import { CandidateProfilesService } from './candidate-profiles.service'
import { PrismaModule } from '../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [CandidateProfilesController],
  providers: [CandidateProfilesService],
  exports: [CandidateProfilesService],
})
export class CandidateProfilesModule {}