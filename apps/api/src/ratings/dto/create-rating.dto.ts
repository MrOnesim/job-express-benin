import { IsUUID, IsNumber, IsOptional, IsString, Min, Max, MaxLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { RatingType } from '@prisma/client'

export class CreateRatingDto {
  @ApiProperty({ example: 'user-123' })
  @IsUUID()
  targetId: string

  @ApiProperty({ enum: RatingType })
  @IsString()
  type: RatingType

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsNumber()
  @Min(1)
  @Max(5)
  score: number

  @ApiPropertyOptional({ example: 'Great experience working with this company', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string

  @ApiPropertyOptional({ example: 'application-456' })
  @IsOptional()
  @IsUUID()
  applicationId?: string

  @ApiPropertyOptional({ example: 'job-789' })
  @IsOptional()
  @IsUUID()
  jobId?: string
}