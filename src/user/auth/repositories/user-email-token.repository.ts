import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { UserEmailToken } from '../entities/user-email-token.entity';

@Injectable()
export class UserEmailTokenRepository extends AbstractRepository<UserEmailToken> {
  constructor(
    @InjectRepository(UserEmailToken)
    repository: Repository<UserEmailToken>,
  ) {
    super(repository);
  }

  public findByToken(token: string) {
    return this.findOne({ token }, ['user']);
  }

  public async deleteByUserId(userId: number) {
    await this.repository.delete({ user: { id: userId } });
  }
}
