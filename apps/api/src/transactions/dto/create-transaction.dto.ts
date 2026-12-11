import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Min, MaxLength } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { TransactionType, PaymentProvider, Currency } from '@prisma/client'

export class CreateTransactionDto {
  @ApiProperty({ enum: TransactionType })
  @IsEnum(TransactionType)
  type: TransactionType

  @ApiProperty({ example: 50000 })
  @IsNumber()
  @Min(1)
  amount: number

  @ApiProperty({ enum: Currency, default: Currency.XOF })
  @IsEnum(Currency)
  currency: Currency

  @ApiProperty({ enum: PaymentProvider })
  @IsEnum(PaymentProvider)
  provider: PaymentProvider

  @ApiPropertyOptional({ example: 'job-123' })
  @IsOptional()
  @IsUUID()
  jobId?: string

  @ApiPropertyOptional({ example: 'application-456' })
  @IsOptional()
  @IsUUID()
  applicationId?: string

  @ApiPropertyOptional({ example: 'Premium job posting', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string

  @ApiPropertyOptional({ example: 'https://example.com/success' })
  @IsOptional()
  @IsString()
  successUrl?: string

  @ApiPropertyOptional({ example: 'https://example.com/cancel' })
  @IsOptional()
  @IsString()
  cancelUrl?: string
}