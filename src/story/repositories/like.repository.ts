import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Like } from '../entities/like.entity';
import { Story } from '../entities/story.entity';

@Injectable()
export class LikeRepository extends AbstractRepository<Like> {
  constructor(
    @InjectRepository(Like)
    repository: Repository<Like>,
  ) {
    super(repository);
  }

  public findLikeWithManager(
    manager: EntityManager,
    userId: number,
    storyId: number,
  ): Promise<Like | null> {
    return manager.findOne(Like, {
      where: { user: { id: userId }, story: { id: storyId } },
    });
  }

  // --- Like / Unlike (atomic: like row + story.likeCount) ---
  public async addLikeWithManager(
    manager: EntityManager,
    userId: number,
    storyId: number,
  ): Promise<void> {
    const like = manager.create(Like, {
      user: { id: userId },
      story: { id: storyId },
    });
    await manager.save(like);
    await manager.increment(Story, { id: storyId }, 'likeCount', 1);
  }

  public async removeLikeWithManager(
    manager: EntityManager,
    userId: number,
    storyId: number,
  ): Promise<void> {
    await manager.delete(Like, {
      user: { id: userId },
      story: { id: storyId },
    });
    await manager.decrement(Story, { id: storyId }, 'likeCount', 1);
  }

  // --- Count ---
  public isLikedByUser(userId: number, storyId: number): Promise<boolean> {
    return this.isExists({
      user: { id: userId },
      story: { id: storyId },
    });
  }
}
