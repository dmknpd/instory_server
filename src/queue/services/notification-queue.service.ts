import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { NOTIFICATION_TYPE_MAP } from 'src/notification/notification.constants';
import { NotificationType } from 'src/notification/entities/notification.entity';

export interface NotificationJobData {
  type: 'like' | 'comment' | 'story_reply' | 'comment_like';
  recipientId: number;
  actorId: number;
  storyId: number;
  pageId?: number;
}

@Injectable()
export class NotificationQueueService {
  constructor(@InjectQueue('notification') private readonly queue: Queue) {}

  public async addLikeNotification(
    recipientId: number,
    actorId: number,
    storyId: number,
  ): Promise<void> {
    await this.addNotification(
      NOTIFICATION_TYPE_MAP.like,
      recipientId,
      actorId,
      storyId,
    );
  }

  public async addCommentNotification(
    recipientId: number,
    actorId: number,
    storyId: number,
  ): Promise<void> {
    await this.addNotification(
      NOTIFICATION_TYPE_MAP.comment,
      recipientId,
      actorId,
      storyId,
    );
  }

  public async addStoryReplyNotification(
    recipientId: number,
    actorId: number,
    storyId: number,
  ): Promise<void> {
    await this.addNotification(
      NOTIFICATION_TYPE_MAP.story_reply,
      recipientId,
      actorId,
      storyId,
    );
  }

  public async addCommentLikeNotification(
    recipientId: number,
    actorId: number,
    storyId: number,
  ): Promise<void> {
    await this.addNotification(
      NOTIFICATION_TYPE_MAP.comment_like,
      recipientId,
      actorId,
      storyId,
    );
  }

  private async addNotification(
    type: NotificationType,
    recipientId: number,
    actorId: number,
    storyId: number,
  ): Promise<void> {
    await this.queue.add('send-notification', {
      type,
      recipientId,
      actorId,
      storyId,
    });
  }
}
