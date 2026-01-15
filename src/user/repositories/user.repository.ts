import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { User } from '../entities/user.entity';
import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Repository } from 'typeorm';

@Injectable()
export class UserRepository extends AbstractRepository<User> {
  constructor(
    @InjectRepository(User)
    repository: Repository<User>,
  ) {
    super(repository);
  }

  public findByEmail(email: string) {
    return this.findOne({ email });
  }

  public async markAsConfirmed(userId: number) {
    return this.update(userId, { confirmed: true });
  }

  public async updatePassword(userId: number, password: string) {
    return this.update(userId, { password });
  }

  public async updateAvatar(userId: number, avatar: string) {
    return this.update(userId, { avatar });
  }
}
