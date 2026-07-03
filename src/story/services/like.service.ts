import { Injectable, NotFoundException } from '@nestjs/common';

import { LikeRepository } from '../repositories/like.repository';
import { StoryRepository } from '../repositories/story.repository';
import { CacheService } from 'src/cache/cache.service';
import { CacheKeys } from 'src/cache/cache-keys';
import { NotificationQueueService } from 'src/queue/services/notification-queue.service';

export interface ToggleLikeResult {
  liked: boolean;
  likeCount: number;
}

@Injectable()
export class LikeService {
  constructor(
    private readonly likeRepository: LikeRepository,
    private readonly storyRepository: StoryRepository,
    private readonly cacheService: CacheService,
    private readonly notificationQueueService: NotificationQueueService,
  ) {}

  public isLikedByUser(userId: number, storyId: number): Promise<boolean> {
    return this.likeRepository.isLikedByUser(userId, storyId);
  }

  public async toggleLike(
    userId: number,
    storyId: number,
  ): Promise<ToggleLikeResult> {
    const story = await this.storyRepository.findOneById(storyId, ['author']);
    if (!story) {
      throw new NotFoundException('Story not found');
    }

    const result = await this.likeRepository.manager.transaction(
      async (manager) => {
        const existing = await this.likeRepository.findLikeWithManager(
          manager,
          userId,
          storyId,
        );

        if (existing) {
          const likeCount = await this.likeRepository.removeLikeWithManager(
            manager,
            userId,
            storyId,
          );
          return { liked: false, likeCount };
        }

        const likeCount = await this.likeRepository.addLikeWithManager(
          manager,
          userId,
          storyId,
        );
        return { liked: true, likeCount };
      },
    );

    await this.invalidateStoryCaches(storyId);

    if (result.liked && story.author.id !== userId) {
      await this.notificationQueueService.addLikeNotification(
        story.author.id,
        userId,
        storyId,
      );
    }

    return result;
  }

  private async invalidateStoryCaches(storyId: number): Promise<void> {
    await this.cacheService.del(CacheKeys.storyDetail(storyId));
    await this.cacheService.delByPattern('stories:list:*');
    await this.cacheService.delByPattern('stories:liked:*');
  }
}
