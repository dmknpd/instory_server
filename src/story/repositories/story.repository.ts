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
      relations: ['author', 'pages', 'pages.media', 'pages.comments'],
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
}
