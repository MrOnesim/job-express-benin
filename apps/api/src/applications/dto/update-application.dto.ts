import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { ApplicationStatus } from '@prisma/client'

export class UpdateApplicationStatusDto {
  @ApiProperty({ enum: ApplicationStatus })
  @IsEnum(ApplicationStatus)
  status: ApplicationStatus

  @ApiPropertyOptional({ example: 'Candidate lacks required experience', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  feedback?: string
}

export class ScheduleInterviewDto {
  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  @IsString()
  scheduledAt: string

  @ApiPropertyOptional({ example: 'Zoom', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  location?: string

  @ApiPropertyOptional({ example: 'https://zoom.us/j/123456789', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  meetingUrl?: string

  @ApiPropertyOptional({ example: 'Technical interview with team lead', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string
}