import { PartialType } from '@nestjs/swagger'
import { CreateJobDto } from './create-job.dto'
import { JobStatus } from '@prisma/client'
import { IsOptional, IsEnum } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateJobDto extends PartialType(CreateJobDto) {
  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus
}