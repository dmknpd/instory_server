import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
import { User } from '../entities/user.entity';
import { AlreadyExistsException } from 'src/common/exceptions/already-exist.exception';
import { nanoid } from 'nanoid';

@Injectable()
export class UserService {
  constructor(private readonly repository: UserRepository) {}

  public async createUser(
    email: string,
    hashedPassword: string,
  ): Promise<User> {
    const existingUser = await this.repository.isExists({ email });

    if (existingUser) {
      throw new AlreadyExistsException('User', 'email');
    }

    const username = await this.getUsernameFromEmail(email);

    const user = await this.repository.create({
      email,
      password: hashedPassword,
      username,
    });

    return user;
  }

  public getById(id: number) {
    return this.repository.findOneById(id);
  }

  public async getByIdOrThrow(id: number) {
    const user = await this.repository.findOneById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  public getByEmail(email: string) {
    return this.repository.findByEmail(email);
  }

  public async markAsConfirmed(userId: number): Promise<void> {
    await this.repository.markAsConfirmed(userId);
  }

  public async changePassword(userId: number, password: string): Promise<void> {
    await this.repository.update(userId, { password });
  }

  // --- Utils ---
  private async getUsernameFromEmail(email: string): Promise<string> {
    const [baseUsername] = email.split('@');
    let username = baseUsername;
    let exists = await this.repository.isExists({ username });

    while (exists) {
      const id = nanoid(7);
      username = `${baseUsername}_${id}`;
      exists = await this.repository.isExists({ username });
    }

    return username;
  }
}
