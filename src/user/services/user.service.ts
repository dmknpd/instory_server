import { Injectable, NotFoundException } from '@nestjs/common';

import { CacheService } from 'src/cache/cache.service';
import { CacheKeys } from 'src/cache/cache-keys';
import { CACHE_TTL } from 'src/cache/cache.constants';
import bcrypt from 'bcrypt';
import { nanoid } from 'nanoid';

import { UserRepository } from '../repositories/user.repository';
import { User } from '../entities/user.entity';
import { AlreadyExistsException } from 'src/common/exceptions/already-exist.exception';
import { ConfigService } from '@nestjs/config';
import { ChangePasswordDto } from '../dtos/change-password.dto';
import { ValidationException } from 'src/common/exceptions/validation.exception';
import { UploadService } from 'src/upload/services/upload.service';
import { UploadQueueService } from 'src/queue/services/upload-queue.service';

@Injectable()
export class UserService {
  private readonly bcryptSalt: number;

  constructor(
    private readonly repository: UserRepository,
    private readonly uploadService: UploadService,
    private readonly configService: ConfigService,
    private readonly uploadQueueService: UploadQueueService,
    private readonly cacheService: CacheService,
  ) {
    this.bcryptSalt = Number(
      this.configService.getOrThrow<number>('BCRYPT_SALT'),
    );
  }

  public async createUser(email: string, password: string): Promise<User> {
    const existingUser = await this.repository.isExists({ email });

    if (existingUser) {
      throw new AlreadyExistsException('User', 'email');
    }

    const hashedPassword = await this.hashPassword(password);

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
    const { data: user } = await this.cacheService.wrap<User>(
      CacheKeys.userDetail(id),
      async () => {
        const found = await this.repository.findOneById(id);
        if (!found) {
          throw new NotFoundException('User not found');
        }
        return found;
      },
      CACHE_TTL.USER_DETAIL,
    );

    // Attach fresh counts (not cached, as they change frequently)
    const [storiesCount, commentsCount] = await Promise.all([
      this.repository.countUserStories(id),
      this.repository.countUserComments(id),
    ]);

    return { ...user, storiesCount, commentsCount };
  }

  public getByEmail(email: string) {
    return this.repository.findByEmail(email);
  }

  // Update
  public async markAsConfirmed(userId: number): Promise<void> {
    await this.repository.markAsConfirmed(userId);
  }

  public async saveAndUpdateAvatar(
    userId: number,
    avatar: Express.Multer.File,
  ) {
    const user = await this.getByIdOrThrow(userId);

    const { key } = await this.uploadService.saveAvatar(avatar, user.id);

    if (user.avatar) {
      await this.uploadQueueService.deleteAvatar(user.avatar);
    }

    await this.repository.updateAvatar(user.id, key);

    await this.cacheService.del(CacheKeys.userDetail(user.id));
  }

  public async hashAndUpdatePassword(
    userId: number,
    password: string,
  ): Promise<void> {
    const hashedPassword = await this.hashPassword(password);

    await this.repository.updatePassword(userId, hashedPassword);
  }

  public async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<void> {
    const { oldPassword, password } = dto;

    const user = await this.getByIdOrThrow(userId);

    const isOldPasswordValid = await this.comparePassword(
      oldPassword,
      user.password,
    );

    if (!isOldPasswordValid) {
      throw new ValidationException({
        oldPassword: 'Old password is incorrect',
      });
    }

    const isSamePassword = await this.comparePassword(password, user.password);

    if (isSamePassword) {
      throw new ValidationException({
        password: 'New password must be different from old password',
      });
    }

    await this.hashAndUpdatePassword(userId, password);

    await this.cacheService.del(CacheKeys.userDetail(userId));
  }

  // --- Utils ---
  public async comparePassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.bcryptSalt);
  }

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
