import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';

import { TokenRepository } from '../repositories/token.repository';
import { JwtPayload, JwtTokenPair } from '../types/jwt.type';
import { User } from 'src/user/entities/user.entity';
import { UserRefreshToken } from '../entities/user-refresh-token.entity';

type TimeUnit = `${number}s` | `${number}m` | `${number}h` | `${number}d`;

@Injectable()
export class TokenService {
  constructor(
    private readonly repository: TokenRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  public async generateTokenPair(
    user: User,
    device: string,
  ): Promise<JwtTokenPair> {
    const accessToken = await this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user, device);

    return {
      accessToken,
      refreshToken,
    };
  }

  public async rotateRefreshToken(
    oldRefreshToken: string,
    device: string,
  ): Promise<JwtTokenPair> {
    const tokenEntity = await this.getValidTokenEntity(oldRefreshToken, device);

    await this.repository.deleteById(tokenEntity.id);

    const tokens = await this.generateTokenPair(tokenEntity.user, device);

    return tokens;
  }

  // --- Revoke ---
  public async revokeRefreshToken(
    token: string,
    device: string,
  ): Promise<void> {
    const tokenEntity = await this.getValidTokenEntity(token, device);

    await this.repository.deleteById(tokenEntity.id);
  }

  public async revokeAllRefreshTokens(token: string, device: string) {
    const tokenEntity = await this.getValidTokenEntity(token, device);

    await this.repository.deleteAllByUser(tokenEntity.user.id);
  }

  private async generateRefreshToken(
    user: User,
    device: string,
  ): Promise<string> {
    const secret = this.configService.get<string>('JWT_REFRESH_SECRET');
    const expiresIn = this.configService.getOrThrow<string>(
      'JWT_REFRESH_EXPIRATION',
    ) as TimeUnit;

    const payload = this.getTokenPayload(user);

    const refreshToken = await this.jwtService.signAsync<JwtPayload>(payload, {
      secret,
      expiresIn,
    });

    const hashedToken = await this.hashToken(refreshToken);

    const expiresAt = new Date();
    const days = this.extractNumberFromDuration(expiresIn);
    expiresAt.setDate(expiresAt.getDate() + days);

    // Ensure only one refresh token per device
    await this.repository.deleteByUserAndDevice(user.id, device);

    await this.repository.create({
      token: hashedToken,
      expires_at: expiresAt,
      user,
      device,
    });

    return refreshToken;
  }

  private async generateAccessToken(user: User): Promise<string> {
    const secret = this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const expiresIn = this.configService.getOrThrow<string>(
      'JWT_ACCESS_EXPIRATION',
    ) as TimeUnit;

    const payload = this.getTokenPayload(user);

    const accessToken = await this.jwtService.signAsync<JwtPayload>(payload, {
      secret,
      expiresIn,
    });

    return accessToken;
  }

  private async getValidTokenEntity(
    token: string,
    device: string,
  ): Promise<UserRefreshToken> {
    const tokenEntity = await this.validateRefreshTokenEntity(token, device);

    if (!tokenEntity) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return tokenEntity;
  }

  private async validateRefreshTokenEntity(
    refreshToken: string,
    device: string,
  ): Promise<UserRefreshToken | null> {
    const secret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');

    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret,
      });
    } catch {
      return null;
    }

    const tokenEntity = await this.repository.findByUserAndDevice(
      payload.sub,
      device,
    );

    if (!tokenEntity) {
      return null;
    }

    const isExpired =
      tokenEntity.expires_at && tokenEntity.expires_at.getTime() < Date.now();

    if (isExpired) {
      await this.repository.deleteById(tokenEntity.id);
      return null;
    }

    return tokenEntity;
  }

  // --- Utils ---
  private getTokenPayload(user: User): JwtPayload {
    return { sub: user.id, username: user.username };
  }

  private async hashToken(token: string): Promise<string> {
    const salt = Number(this.configService.getOrThrow<number>('BCRYPT_SALT'));
    return bcrypt.hash(token, salt);
  }

  private async compareToken(token: string, hash: string): Promise<boolean> {
    return bcrypt.compare(token, hash);
  }

  private extractNumberFromDuration(duration: string): number {
    const match = duration.match(/^(\d+)[a-zA-Z]+$/);
    if (!match) {
      throw new Error('Invalid duration format');
    }
    return parseInt(match[1], 10);
  }
}
