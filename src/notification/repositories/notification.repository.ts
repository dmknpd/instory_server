import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Notification } from '../entities/notification.entity';

@Injectable()
export class NotificationRepository extends AbstractRepository<Notification> {
  constructor(
    @InjectRepository(Notification)
    repository: Repository<Notification>,
  ) {
    super(repository);
  }

  public findByRecipientPaginated(
    recipientId: number,
    skip: number,
    take: number,
  ): Promise<[Notification[], number]> {
    return this.repository.findAndCount({
      where: { recipient: { id: recipientId } },
      relations: ['actor', 'story'],
      order: { createdAt: 'DESC' },
      skip,
      take,
    });
  }

  public countUnreadByRecipient(recipientId: number): Promise<number> {
    return this.repository.count({
      where: {
        recipient: { id: recipientId },
        isRead: false,
      },
    });
  }

  public async markAsRead(id: number): Promise<void> {
    await this.repository.update(id, { isRead: true });
  }

  public async markAllAsRead(recipientId: number): Promise<void> {
    await this.repository.update(
      { recipient: { id: recipientId }, isRead: false },
      { isRead: true },
    );
  }

  public findByIdWithActor(id: number): Promise<Notification | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['actor', 'story'],
    });
  }
}
