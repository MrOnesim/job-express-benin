import { IsString, IsOptional, IsArray, ValidateNested, MaxLength, MinLength } from 'class-validator'
import { Type } from 'class-transformer'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

class AttachmentDto {
  @ApiProperty({ example: 'https://example.com/cv.pdf' })
  @IsString()
  url: string

  @ApiProperty({ example: 'cv' })
  @IsString()
  type: string

  @ApiProperty({ example: 'John_Doe_CV.pdf' })
  @IsString()
  name: string
}

export class CreateApplicationDto {
  @ApiProperty({ example: 'job-123' })
  @IsString()
  jobId: string

  @ApiPropertyOptional({ example: 'I am very interested in this position...', maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  coverLetter?: string

  @ApiPropertyOptional({ type: [AttachmentDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  attachments?: AttachmentDto[]

  @ApiPropertyOptional({ example: '500000' })
  @IsOptional()
  @IsString()
  expectedSalary?: string
}