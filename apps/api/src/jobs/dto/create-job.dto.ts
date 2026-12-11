import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  Max,
  IsDateString,
  IsBoolean,
  MaxLength,
  MinLength,
} from 'class-validator'
import { Type } from 'class-transformer'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { JobType, ExperienceLevel, WorkMode, Currency } from '@prisma/client'

class LocationDto {
  @ApiProperty({ example: 'Cotonou' })
  @IsString()
  @MaxLength(100)
  city: string

  @ApiPropertyOptional({ example: 'Littoral' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  region?: string

  @ApiPropertyOptional({ example: 'Benin' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string

  @ApiPropertyOptional({ example: '6.3703, 2.3912' })
  @IsOptional()
  @IsString()
  coordinates?: string

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  remoteAllowed?: boolean
}

class SalaryDto {
  @ApiPropertyOptional({ example: 500000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  min?: number

  @ApiPropertyOptional({ example: 1000000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  max?: number

  @ApiPropertyOptional({ enum: Currency, default: Currency.XOF })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency

  @ApiPropertyOptional({ example: 'MONTHLY' })
  @IsOptional()
  @IsString()
  period?: string

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  negotiable?: boolean
}

export class CreateJobDto {
  @ApiProperty({ example: 'Senior Full Stack Developer', minLength: 5, maxLength: 150 })
  @IsString()
  @MinLength(5)
  @MaxLength(150)
  title: string

  @ApiProperty({ example: 'We are looking for a senior developer...', minLength: 50 })
  @IsString()
  @MinLength(50)
  description: string

  @ApiPropertyOptional({ example: 'Requirements: 5+ years experience...' })
  @IsOptional()
  @IsString()
  requirements?: string

  @ApiPropertyOptional({ example: 'Benefits: Health insurance, remote work...' })
  @IsOptional()
  @IsString()
  benefits?: string

  @ApiProperty({ enum: JobType })
  @IsEnum(JobType)
  type: JobType

  @ApiProperty({ enum: ExperienceLevel })
  @IsEnum(ExperienceLevel)
  experienceLevel: ExperienceLevel

  @ApiProperty({ enum: WorkMode })
  @IsEnum(WorkMode)
  workMode: WorkMode

  @ApiProperty({ type: LocationDto })
  @ValidateNested()
  @Type(() => LocationDto)
  location: LocationDto

  @ApiPropertyOptional({ type: SalaryDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SalaryDto)
  salary?: SalaryDto

  @ApiPropertyOptional({ type: [String], example: ['React', 'Node.js', 'TypeScript'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[]

  @ApiPropertyOptional({ type: [String], example: ['cat-1', 'cat-2'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categoryIds?: string[]

  @ApiPropertyOptional({ example: '2024-12-31T23:59:59Z' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  openings?: number

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isUrgent?: boolean
}