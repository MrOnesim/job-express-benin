import { IsString } from 'class-validator'
import { ApiProperty } from '@nestjs/swagger'

export class VerifyEmailDto {
  @ApiProperty({ example: 'abc123-token' })
  @IsString({ message: 'Token requis' })
  token: string
}