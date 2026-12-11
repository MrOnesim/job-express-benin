import { IsString, IsOptional, IsArray, ValidateNested, IsUUID } from 'class-validator'
import { Type } from 'class-transformer'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

class ParticipantDto {
  @ApiProperty()
  @IsUUID()
  userId: string
}

export class CreateConversationDto {
  @ApiPropertyOptional({ example: 'job-123' })
  @IsOptional()
  @IsString()
  jobId?: string

  @ApiPropertyOptional({ example: 'application-456' })
  @IsOptional()
  @IsString()
  applicationId?: string

  @ApiProperty({ type: [ParticipantDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParticipantDto)
  participants: ParticipantDto[]

  @ApiPropertyOptional({ example: 'Interview scheduling' })
  @IsOptional()
  @IsString()
  subject?: string
}