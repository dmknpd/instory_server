import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';

import { TokenRepository } from '../repositories/token.repository';
import {
  AccessJwtPayload,
  JwtTokenPair,
  RefreshJwtPayload,
  RefreshTokenData,
} from '../types/jwt.type';
import { User } from 'src/user/entities/user.entity';
import { UserRefreshToken } from '../entities/user-refresh-token.entity';
import { randomUUID } from 'crypto';

type TimeUnit = `${number}s` | `${number}m` | `${number}h` | `${number}d`;

@Injectable()
export class TokenService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessExpiresIn: TimeUnit;
  private readonly refreshExpiresIn: TimeUnit;
  private readonly bcryptSalt: number;

  constructor(
    private readonly repository: TokenRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    // Access
    this.accessSecret =
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    this.accessExpiresIn = this.configService.getOrThrow<TimeUnit>(
      'JWT_ACCESS_EXPIRATION',
    );

    // Refresh
    this.refreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    this.refreshExpiresIn = this.configService.getOrThrow<TimeUnit>(
      'JWT_REFRESH_EXPIRATION',
    );

    // Salt
    this.bcryptSalt = Number(configService.getOrThrow<number>('BCRYPT_SALT'));
  }

  public async generateTokenPair(
    user: User,
    device: string,
  ): Promise<JwtTokenPair> {
    const accessToken = await this.generateAccessToken(user);
    const { token: refreshToken, expiresIn: refreshExpiresIn } =
      await this.generateRefreshToken(user, device);

    return {
      accessToken,
      refreshToken,
      refreshExpiresIn,
    };
  }

  public async rotateRefreshToken(
    oldRefreshToken: string,
    device: string,
  ): Promise<JwtTokenPair> {
    const tokenEntity = await this.getVerifiedTokenOrThrow(oldRefreshToken);

    if (tokenEntity.device !== device) {
      throw new UnauthorizedException('Refresh token device mismatch');
    }

    await this.repository.deleteById(tokenEntity.id);

    const tokens = await this.generateTokenPair(tokenEntity.user, device);

    return tokens;
  }

  // --- Revoke ---
  public async revokeRefreshToken(token: string): Promise<void> {
    const tokenEntity = await this.getVerifiedTokenOrThrow(token);

    await this.repository.deleteById(tokenEntity.id);
  }

  public async revokeAllRefreshTokens(token: string) {
    const tokenEntity = await this.getVerifiedTokenOrThrow(token);

    await this.repository.deleteAllByUser(tokenEntity.user.id);
  }

  private async generateRefreshToken(
    user: User,
    device: string,
  ): Promise<RefreshTokenData> {
    const jti = randomUUID();
    const payload: RefreshJwtPayload = {
      sub: user.id,
      jti,
    };

    const refreshToken = await this.jwtService.signAsync<RefreshJwtPayload>(
      payload,
      {
        secret: this.refreshSecret,
        expiresIn: this.refreshExpiresIn,
      },
    );

    const hashedToken = await this.hashToken(refreshToken);

    const expiresInMs = this.parseDuration(this.refreshExpiresIn);
    const expiresAt = new Date(Date.now() + expiresInMs);

    // Ensure only one refresh token per device
    await this.repository.deleteByUserAndDevice(user.id, device);

    await this.repository.create({
      token: hashedToken,
      jti,
      expires_at: expiresAt,
      user,
      device,
    });

    return {
      token: refreshToken,
      expiresIn: expiresInMs,
    };
  }

  private async generateAccessToken(user: User): Promise<string> {
    const payload: AccessJwtPayload = {
      sub: user.id,
      username: user.username,
    };

    const accessToken = await this.jwtService.signAsync<AccessJwtPayload>(
      payload,
      {
        secret: this.accessSecret,
        expiresIn: this.accessExpiresIn,
      },
    );

    return accessToken;
  }

  private async getVerifiedTokenOrThrow(
    token: string,
  ): Promise<UserRefreshToken> {
    const tokenEntity = await this.verifyToken(token);

    if (!tokenEntity) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return tokenEntity;
  }

  private async verifyToken(
    refreshToken: string,
  ): Promise<UserRefreshToken | null> {
    try {
      const payload: RefreshJwtPayload = await this.jwtService.verifyAsync(
        refreshToken,
        {
          secret: this.refreshSecret,
        },
      );

      const tokenEntity = await this.repository.findByJti(payload.jti);
      if (!tokenEntity) return null;

      const isMatch = await this.compareToken(refreshToken, tokenEntity.token);
      if (!isMatch) return null;

      const isExpired =
        tokenEntity.expires_at && tokenEntity.expires_at.getTime() < Date.now();

      if (isExpired) {
        await this.repository.deleteById(tokenEntity.id);
        return null;
      }

      return tokenEntity;
    } catch {
      return null;
    }
  }

  // --- Utils ---
  private async hashToken(token: string): Promise<string> {
    return bcrypt.hash(token, this.bcryptSalt);
  }

  private async compareToken(token: string, hash: string): Promise<boolean> {
    return bcrypt.compare(token, hash);
  }

  private parseDuration(duration: TimeUnit): number {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) {
      throw new InternalServerErrorException(
        `Invalid duration format in config: "${duration}". Expected format like "15m", "7d".`,
      );
    }

    const value = Number(match[1]);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value * 1000;
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 60 * 60 * 1000;
      case 'd':
        return value * 24 * 60 * 60 * 1000;
      default:
        throw new InternalServerErrorException(
          `Invalid time unit "${unit}" in duration: "${duration}". Use one of [s, m, h, d].`,
        );
    }
  }
}
