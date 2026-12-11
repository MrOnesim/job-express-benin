import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../prisma/prisma.service'
import { UserStatus } from '@prisma/client'

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_REFRESH_SECRET'),
      issuer: configService.get<string>('JWT_ISSUER'),
      audience: configService.get<string>('JWT_AUDIENCE'),
      passReqToCallback: true,
    })
  }

  async validate(req: Request, payload: { sub: string; type: string }) {
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type')
    }

    const refreshToken = (req as any).body?.refreshToken

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    })

    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token invalid or expired')
    }

    const user = storedToken.user

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Account deactivated')
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      refreshTokenId: storedToken.id,
    }
  }
}