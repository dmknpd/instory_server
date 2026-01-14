import { BadRequestException, Injectable } from '@nestjs/common';
import { nanoid } from 'nanoid';

import { UserEmailTokenRepository } from '../repositories/user-email-token.repository';
import { UserEmailToken } from '../entities/user-email-token.entity';
import { TimeUnit } from '../types/time-unit.type';
import { parseDuration } from 'src/common/utils/parse-duration';

@Injectable()
export class UserEmailTokenService {
  constructor(private readonly repository: UserEmailTokenRepository) {}

  public async createToken(userId: number, expiresIn: TimeUnit = '24h') {
    await this.deleteUserToken(userId);

    const token = nanoid(32);

    const expiresInMs = parseDuration(expiresIn);
    const expiresAt = new Date(Date.now() + expiresInMs);

    const newToken = await this.repository.create({
      token,
      user: { id: userId },
      expires_at: expiresAt,
    });

    return newToken;
  }

  public async validateOrThrow(token: string): Promise<UserEmailToken> {
    const tokenEntity = await this.repository.findByToken(token);

    if (!tokenEntity) {
      throw new BadRequestException('Invalid verification token');
    }

    if (tokenEntity.user.confirmed) {
      throw new BadRequestException('Email already verified');
    }

    if (tokenEntity.expires_at < new Date()) {
      await this.repository.deleteById(tokenEntity.id);
      throw new BadRequestException('Verification token expired');
    }

    return tokenEntity;
  }

  public getByToken(token: string) {
    return this.repository.findByToken(token);
  }

  public async deleteUserToken(userId: number) {
    await this.repository.deleteByUserId(userId);
  }
}
