import { IsString, IsOptional, MaxLength, IsEnum } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { MessageType } from '@prisma/client'

export class SendMessageDto {
  @ApiProperty({ example: 'Hello, I would like to discuss...' })
  @IsString()
  @MaxLength(5000)
  content: string

  @ApiPropertyOptional({ enum: MessageType, default: MessageType.TEXT })
  @IsOptional()
  @IsEnum(MessageType)
  type?: MessageType

  @ApiPropertyOptional({ example: 'https://example.com/file.pdf' })
  @IsOptional()
  @IsString()
  attachmentUrl?: string

  @ApiPropertyOptional({ example: 'document.pdf' })
  @IsOptional()
  @IsString()
  attachmentName?: string

  @ApiPropertyOptional({ example: 'application/pdf' })
  @IsOptional()
  @IsString()
  attachmentType?: string
}