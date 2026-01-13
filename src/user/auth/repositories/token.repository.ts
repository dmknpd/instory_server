import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserRefreshToken } from '../entities/user-refresh-token.entity';
import { AbstractRepository } from 'src/common/repositories/abstract.repository';

@Injectable()
export class TokenRepository extends AbstractRepository<UserRefreshToken> {
  constructor(
    @InjectRepository(UserRefreshToken)
    repository: Repository<UserRefreshToken>,
  ) {
    super(repository);
  }

  public findAllByUserId(userId: number): Promise<UserRefreshToken[]> {
    return this.repository.find({
      where: { user: { id: userId } },
      relations: ['user'],
    });
  }

  public findByUserAndDevice(
    userId: number,
    device: string,
  ): Promise<UserRefreshToken | null> {
    return this.findOne({
      user: { id: userId },
      device,
    });
  }

  public async deleteAllByUser(userId: number): Promise<void> {
    await this.delete({
      user: { id: userId },
    });
  }

  public async deleteByUserAndDevice(
    userId: number,
    device: string,
  ): Promise<void> {
    await this.delete({
      user: { id: userId },
      device,
    });
  }
}
