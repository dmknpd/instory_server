import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { NotificationRepository } from '../repositories/notification.repository';
import { Notification } from '../entities/notification.entity';

@Injectable()
export class NotificationService {
  constructor(private readonly repository: NotificationRepository) {}

  public getByRecipientPaginated(
    recipientId: number,
    page: number,
    limit: number,
  ): Promise<[Notification[], number]> {
    const skip = (page - 1) * limit;
    return this.repository.findByRecipientPaginated(recipientId, skip, limit);
  }

  public getUnreadCount(recipientId: number): Promise<number> {
    return this.repository.countUnreadByRecipient(recipientId);
  }

  public async markAsRead(id: number, recipientId: number): Promise<void> {
    const notification = await this.repository.findOneById(id, ['recipient']);
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }
    if (notification.recipient.id !== recipientId) {
      throw new ForbiddenException(
        'You can only mark your own notifications as read',
      );
    }
    await this.repository.markAsRead(id);
  }

  public async markAllAsRead(recipientId: number): Promise<void> {
    await this.repository.markAllAsRead(recipientId);
  }
}
