import {
  IsOptional,
  IsString,
  IsEnum,
  IsArray,
  IsNumber,
  Min,
  Max,
  IsDateString,
  IsBoolean,
} from 'class-validator'
import { Type } from 'class-transformer'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { JobType, ExperienceLevel, WorkMode, JobStatus, SortOrder } from '@prisma/client'

export class JobSearchDto {
  @ApiPropertyOptional({ example: 'developer' })
  @IsOptional()
  @IsString()
  q?: string

  @ApiPropertyOptional({ enum: JobType, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(JobType, { each: true })
  types?: JobType[]

  @ApiPropertyOptional({ enum: ExperienceLevel, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(ExperienceLevel, { each: true })
  experienceLevels?: ExperienceLevel[]

  @ApiPropertyOptional({ enum: WorkMode, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(WorkMode, { each: true })
  workModes?: WorkMode[]

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categoryIds?: string[]

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skillIds?: string[]

  @ApiPropertyOptional({ example: 'Cotonou' })
  @IsOptional()
  @IsString()
  city?: string

  @ApiPropertyOptional({ example: '6.3703,2.3912,50' })
  @IsOptional()
  @IsString()
  location?: string

  @ApiPropertyOptional({ example: 500000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  salaryMin?: number

  @ApiPropertyOptional({ example: 1000000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  salaryMax?: number

  @ApiPropertyOptional({ enum: Currency })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency

  @ApiPropertyOptional({ example: 'COMPANY_NAME' })
  @IsOptional()
  @IsString()
  companyId?: string

  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isUrgent?: boolean

  @ApiPropertyOptional({ example: 'createdAt' })
  @IsOptional()
  @IsString()
  sortBy?: string

  @ApiPropertyOptional({ enum: SortOrder, default: SortOrder.DESC })
  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number
}

enum Currency {
  XOF = 'XOF',
  USD = 'USD',
  EUR = 'EUR',
}