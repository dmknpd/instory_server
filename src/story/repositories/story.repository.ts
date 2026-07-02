import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Story } from '../entities/story.entity';

@Injectable()
export class StoryRepository extends AbstractRepository<Story> {
  constructor(
    @InjectRepository(Story)
    repository: Repository<Story>,
  ) {
    super(repository);
  }

  public findStoryWithDetails(id: number) {
    return this.repository.findOne({
      where: { id },
      relations: [
        'author',
        'pages',
        'pages.media',
        'parent',
        'parent.pages',
        'parent.author',
        'children',
        'children.pages',
        'children.author',
      ],
      order: {
        pages: { order: 'ASC' },
      },
    });
  }

  public async createStoryWithManager(
    manager: EntityManager,
    userId: number,
    isDraft?: boolean,
    parentId?: number,
  ): Promise<Story> {
    const newStory = manager.create(Story, {
      isDraft,
      author: { id: userId },
      parent: { id: parentId },
    });

    return manager.save(newStory);
  }

  public findStoriesPaginated(
    skip: number,
    take: number,
    order: 'ASC' | 'DESC' = 'DESC',
    userId?: number,
  ): Promise<[Story[], number]> {
    const query = this.repository
      .createQueryBuilder('story')
      .leftJoinAndSelect('story.author', 'author')
      .leftJoinAndSelect(
        'story.pages',
        'pages',
        'pages.order = (SELECT MIN(p.order) FROM pages p WHERE p."storyId" = story.id)',
      )
      .leftJoinAndSelect('pages.media', 'media')
      .where('story.isDraft = :isDraft', { isDraft: false });

    if (userId) {
      query.andWhere('author.id = :userId', { userId });
    }

    query.orderBy('story.createdAt', order).take(take).skip(skip);

    return query.getManyAndCount();
  }

  public findPopularStoriesPaginated(
    skip: number,
    take: number,
    order: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[Story[], number]> {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const commentCondition = `(SELECT COUNT(*) FROM comments c
      JOIN pages cp ON c."pageId" = cp.id
      WHERE cp."storyId" = story.id AND c."createdAt" >= :threeDaysAgo) >= :commentThreshold`;

    const likeCondition = `(SELECT COUNT(*) FROM likes l
      WHERE l."storyId" = story.id AND l."createdAt" >= :threeDaysAgo) >= :likeThreshold`;

    const replyCondition = `(SELECT COUNT(*) FROM stories child
      WHERE child."parentId" = story.id AND child."createdAt" >= :threeDaysAgo) >= :replyThreshold`;

    const query = this.repository
      .createQueryBuilder('story')
      .leftJoinAndSelect('story.author', 'author')
      .leftJoinAndSelect(
        'story.pages',
        'pages',
        'pages.order = (SELECT MIN(p.order) FROM pages p WHERE p."storyId" = story.id)',
      )
      .leftJoinAndSelect('pages.media', 'media')
      .where('story.isDraft = :isDraft', { isDraft: false })
      .andWhere(
        `(${commentCondition} OR ${likeCondition} OR ${replyCondition})`,
        {
          threeDaysAgo,
          commentThreshold: 3,
          likeThreshold: 5,
          replyThreshold: 3,
        },
      )
      .orderBy('story.createdAt', order)
      .take(take)
      .skip(skip);

    return query.getManyAndCount();
  }

  public findDraftsByUserPaginated(
    userId: number,
    skip: number,
    take: number,
    order: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[Story[], number]> {
    const query = this.repository
      .createQueryBuilder('story')
      .leftJoinAndSelect('story.author', 'author')
      .leftJoinAndSelect(
        'story.pages',
        'pages',
        'pages.order = (SELECT MIN(p.order) FROM pages p WHERE p."storyId" = story.id)',
      )
      .leftJoinAndSelect('pages.media', 'media')
      .where('story.isDraft = :isDraft', { isDraft: true })
      .andWhere('author.id = :userId', { userId });

    query.orderBy('story.updatedAt', order).take(take).skip(skip);

    return query.getManyAndCount();
  }

  public findLikedStoriesPaginated(
    userId: number,
    skip: number,
    take: number,
    order: 'ASC' | 'DESC' = 'DESC',
  ): Promise<[Story[], number]> {
    const query = this.repository
      .createQueryBuilder('story')
      .innerJoin('story.likes', 'like', 'like.user.id = :userId', { userId })
      .leftJoinAndSelect('story.author', 'author')
      .leftJoinAndSelect(
        'story.pages',
        'pages',
        'pages.order = (SELECT MIN(p.order) FROM pages p WHERE p."storyId" = story.id)',
      )
      .leftJoinAndSelect('pages.media', 'media')
      .where('story.isDraft = :isDraft', { isDraft: false })
      .addSelect('like.createdAt')
      .orderBy('like.createdAt', order)
      .take(take)
      .skip(skip);

    return query.getManyAndCount();
  }
}
