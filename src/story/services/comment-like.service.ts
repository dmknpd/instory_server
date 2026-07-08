import { Injectable, NotFoundException } from '@nestjs/common';

import { CommentLikeRepository } from '../repositories/comment-like.repository';
import { CommentRepository } from '../repositories/comment.repository';
import { CacheService } from 'src/cache/cache.service';
import { CacheKeys } from 'src/cache/cache-keys';
import { NotificationQueueService } from 'src/queue/services/notification-queue.service';

export interface ToggleLikeResult {
  liked: boolean;
}

@Injectable()
export class CommentLikeService {
  constructor(
    private readonly likeRepository: CommentLikeRepository,
    private readonly commentRepository: CommentRepository,
    private readonly cacheService: CacheService,
    private readonly notificationQueueService: NotificationQueueService,
  ) {}

  public async toggleLike(
    userId: number,
    commentId: number,
  ): Promise<ToggleLikeResult> {
    const comment = await this.commentRepository.findOneById(commentId, [
      'user',
      'page',
      'page.story',
    ]);

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    const storyId = comment.page.story.id;

    const result = await this.likeRepository.manager.transaction(
      async (manager) => {
        const existing = await this.likeRepository.findLikeWithManager(
          manager,
          userId,
          commentId,
        );

        if (existing) {
          await this.likeRepository.removeLikeWithManager(
            manager,
            userId,
            commentId,
          );
          return { liked: false };
        }

        await this.likeRepository.addLikeWithManager(
          manager,
          userId,
          commentId,
        );
        return { liked: true };
      },
    );

    await this.invalidateStoryCaches(storyId);

    if (result.liked && comment.user && comment.user.id !== userId) {
      await this.notificationQueueService.addCommentLikeNotification(
        comment.user.id,
        userId,
        storyId,
      );
    }

    return result;
  }

  private async invalidateStoryCaches(storyId: number): Promise<void> {
    await this.cacheService.del(CacheKeys.storyDetail(storyId));
  }
}
