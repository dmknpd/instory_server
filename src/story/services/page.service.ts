import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { PageRepository } from '../repositories/page.repository';
import { Media } from '../entities/media.entity';
import { CleanupQueueService } from 'src/queue/services/cleanup-queue.service';
import { Page } from '../entities/page.entity';
import { CacheService } from 'src/cache/cache.service';
import { CacheKeys } from 'src/cache/cache-keys';

@Injectable()
export class PageService {
  constructor(
    private readonly repository: PageRepository,
    private readonly cleanupQueueService: CleanupQueueService,
    private readonly cacheService: CacheService,
  ) {}

  public async getByIdOrThrow(id: number, relations?: string[]) {
    const page = await this.repository.findOneById(id, relations);

    if (!page) {
      throw new NotFoundException('Page not found');
    }

    return page;
  }

  public async deleteById(id: number, userId: number) {
    const page = await this.getByIdOrThrow(id, [
      'media',
      'story',
      'story.author',
    ]);

    this.validateOwnership(page, userId);

    const { order, story } = page;

    const pageCount = await this.repository.countByStoryId(story.id);

    if (pageCount <= 1) {
      throw new BadRequestException('Cannot delete the last page of a story');
    }

    // Page may have no media if background processing permanently failed
    let dirName: string | undefined;
    if (page.media) {
      dirName = page.media.dirName;
    }

    await this.repository.manager.transaction(async (manager) => {
      await this.repository.deleteByIdWithManager(manager, id);
      await this.repository.shiftOrdersDown(manager, story.id, order);
    });

    // Only delete files after successful DB commit
    if (dirName) {
      await this.cleanupQueueService.deleteFolders([dirName]);
    }

    await this.cacheService.del(CacheKeys.storyDetail(story.id));
  }

  public createPageWithManager(
    manager: EntityManager,
    storyId: number,
    data: {
      title: string;
      description?: string;
      order: number;
      media: Media;
    },
  ) {
    return this.repository.createPageWithManager(manager, storyId, data);
  }

  public updatePageWithManager(
    manager: EntityManager,
    id: number,
    data: {
      title?: string;
      description?: string;
      order?: number;
      media?: Media;
    },
  ) {
    return this.repository.updatePageWithManager(manager, id, data);
  }

  public async deletePageWithManager(
    manager: EntityManager,
    id: number,
  ): Promise<void> {
    await this.repository.deleteByIdWithManager(manager, id);
  }

  private validateOwnership(page: Page, userId: number) {
    if (page.story.author.id !== userId) {
      throw new ForbiddenException(
        'Only the story author can perform this action',
      );
    }
  }
}
