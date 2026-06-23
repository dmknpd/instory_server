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

  // --- Find ---
  public findLike(userId: number, storyId: number): Promise<Like | null> {
    return this.repository.findOne({
      where: { user: { id: userId }, story: { id: storyId } },
    });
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

  // --- Create ---
  public createLike(userId: number, storyId: number): Promise<Like> {
    return this.create({
      user: { id: userId },
      story: { id: storyId },
    });
  }

  public createLikeWithManager(
    manager: EntityManager,
    userId: number,
    storyId: number,
  ): Promise<Like> {
    const like = manager.create(Like, {
      user: { id: userId },
      story: { id: storyId },
    });
    return manager.save(like);
  }

  // --- Delete ---
  public deleteLike(userId: number, storyId: number): Promise<void> {
    return this.delete({
      user: { id: userId },
      story: { id: storyId },
    });
  }

  public async deleteLikeWithManager(
    manager: EntityManager,
    userId: number,
    storyId: number,
  ): Promise<void> {
    await manager.delete(Like, {
      user: { id: userId },
      story: { id: storyId },
    });
  }

  // --- Like / Unlike (atomic: like row + story.likeCount) ---
  public async addLikeWithManager(
    manager: EntityManager,
    userId: number,
    storyId: number,
  ): Promise<number> {
    const like = manager.create(Like, {
      user: { id: userId },
      story: { id: storyId },
    });
    await manager.save(like);
    await manager.increment(Story, { id: storyId }, 'likeCount', 1);
    return this.getStoryLikeCountWithManager(manager, storyId);
  }

  public async removeLikeWithManager(
    manager: EntityManager,
    userId: number,
    storyId: number,
  ): Promise<number> {
    await manager.delete(Like, {
      user: { id: userId },
      story: { id: storyId },
    });
    await manager.decrement(Story, { id: storyId }, 'likeCount', 1);
    return this.getStoryLikeCountWithManager(manager, storyId);
  }

  // --- Count ---
  public isLikedByUser(userId: number, storyId: number): Promise<boolean> {
    return this.isExists({
      user: { id: userId },
      story: { id: storyId },
    });
  }

  public getStoryLikeCount(storyId: number): Promise<number> {
    return this.count({ where: { story: { id: storyId } } });
  }

  public getStoryLikeCountWithManager(
    manager: EntityManager,
    storyId: number,
  ): Promise<number> {
    return manager.count(Like, { where: { story: { id: storyId } } });
  }
}
