import { BadRequestException, Injectable } from '@nestjs/common';
import { nanoid } from 'nanoid';
import { EntityManager } from 'typeorm';

import { UserEmailTokenRepository } from '../repositories/user-email-token.repository';
import { UserEmailToken } from '../entities/user-email-token.entity';

@Injectable()
export class UserEmailTokenService {
  constructor(private readonly repository: UserEmailTokenRepository) {}

  public async createToken(userId: number) {
    await this.deleteUserToken(userId);

    const token = nanoid(32);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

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
    await this.repository.delete({ user: { id: userId } });
  }

  public async deleteUserTokenWithManager(
    manager: EntityManager,
    userId: number,
  ): Promise<void> {
    await this.repository.deleteUserTokenWithManager(manager, userId);
  }
}
