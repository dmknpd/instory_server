import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

export interface NotificationJobData {
  type: 'like' | 'comment' | 'story_reply';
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
    await this.queue.add('send-notification', {
      type: 'like',
      recipientId,
      actorId,
      storyId,
    });
  }

  public async addCommentNotification(
    recipientId: number,
    actorId: number,
    storyId: number,
    pageId: number,
  ): Promise<void> {
    await this.queue.add('send-notification', {
      type: 'comment',
      recipientId,
      actorId,
      storyId,
      pageId,
    });
  }

  public async addStoryReplyNotification(
    recipientId: number,
    actorId: number,
    storyId: number,
  ): Promise<void> {
    await this.queue.add('send-notification', {
      type: 'story_reply',
      recipientId,
      actorId,
      storyId,
    });
  }
}
