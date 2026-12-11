import { IsOptional, IsString, MaxLength, MinLength, Matches } from 'class-validator'
import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'John', minLength: 2, maxLength: 50 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName?: string

  @ApiPropertyOptional({ example: 'Doe', minLength: 2, maxLength: 50 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName?: string

  @ApiPropertyOptional({ example: '+229 97 12 34 56' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(/^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,10}$/, {
    message: 'Invalid phone number format',
  })
  phone?: string

  @ApiPropertyOptional({ example: 'fr', enum: ['fr', 'en'] })
  @IsOptional()
  @IsString()
  preferredLanguage?: 'fr' | 'en'

  @ApiPropertyOptional({ example: 'Experienced software developer...' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string

  @ApiPropertyOptional({ example: 'Cotonou, Benin' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  location?: string

  @ApiPropertyOptional({ example: 'https://linkedin.com/in/johndoe' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  linkedinUrl?: string

  @ApiPropertyOptional({ example: 'https://github.com/johndoe' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  githubUrl?: string

  @ApiPropertyOptional({ example: 'https://portfolio.com' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  portfolioUrl?: string
}