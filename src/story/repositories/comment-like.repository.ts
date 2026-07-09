import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { CommentLike } from '../entities/comment-like.entity';
import { Comment } from '../entities/comment.entity';

@Injectable()
export class CommentLikeRepository extends AbstractRepository<CommentLike> {
  constructor(
    @InjectRepository(CommentLike)
    repository: Repository<CommentLike>,
  ) {
    super(repository);
  }

  public findLikeWithManager(
    manager: EntityManager,
    userId: number,
    commentId: number,
  ): Promise<CommentLike | null> {
    return manager.findOne(CommentLike, {
      where: { user: { id: userId }, comment: { id: commentId } },
    });
  }

  // --- like / unlike ---
  public async addLikeWithManager(
    manager: EntityManager,
    userId: number,
    commentId: number,
  ): Promise<void> {
    const like = manager.create(CommentLike, {
      user: { id: userId },
      comment: { id: commentId },
    });
    await manager.save(like);
    await manager.increment(Comment, { id: commentId }, 'likeCount', 1);
  }

  public async removeLikeWithManager(
    manager: EntityManager,
    userId: number,
    commentId: number,
  ): Promise<void> {
    await manager.delete(CommentLike, {
      user: { id: userId },
      comment: { id: commentId },
    });
    await manager.decrement(Comment, { id: commentId }, 'likeCount', 1);
  }
}
