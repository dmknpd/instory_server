import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { PageRepository } from '../repositories/page.repository';
import { Media } from '../entities/media.entity';
import { UpdatePageDto } from '../dtos/page.dto';
import { UploadQueueService } from 'src/queue/services/upload-queue.service';
import { MediaService } from './media.service';
import { Page } from '../entities/page.entity';
import { CacheService } from 'src/cache/cache.service';
import { CacheKeys } from 'src/cache/cache-keys';

@Injectable()
export class PageService {
  constructor(
    private readonly repository: PageRepository,
    private readonly mediaService: MediaService,
    private readonly uploadQueueService: UploadQueueService,
    private readonly cacheService: CacheService,
  ) {}

  public async getByIdOrThrow(id: number, relations?: string[]) {
    const page = await this.repository.findOneById(id, relations);

    if (!page) {
      throw new NotFoundException('Page not found');
    }

    return page;
  }

  public async update(id: number, dto: UpdatePageDto) {
    await this.repository.update(id, dto);
  }

  public async updatePage(
    id: number,
    dto: UpdatePageDto,
    mediaFile: Express.Multer.File,
    userId: number,
  ) {
    const page = await this.getByIdOrThrow(id, [
      'story',
      'story.author',
      'media',
    ]);

    this.validateOwnership(page, userId);

    if (!mediaFile) {
      await this.repository.update(id, dto);
      await this.cacheService.del(CacheKeys.storyDetail(page.story.id));
    } else {
      let newDirName: string | undefined;
      let oldDirName: string | undefined;

      try {
        await this.repository.manager.transaction(async (manager) => {
          const oldPath = page.media.path;
          const oldMediaId = page.media.id;
          oldDirName = oldPath.substring(0, oldPath.lastIndexOf('/'));

          const { media: newMedia, dirName } =
            await this.mediaService.createMediaWithFile(
              manager,
              mediaFile,
              userId,
            );
          newDirName = dirName;

          await this.updatePageWithManager(manager, id, {
            ...dto,
            media: newMedia,
          });

          await this.mediaService.deleteMediaWithManager(manager, oldMediaId);
        });

        if (oldDirName) {
          await this.uploadQueueService.deleteFolders([oldDirName]);
        }

        await this.cacheService.del(CacheKeys.storyDetail(page.story.id));
      } catch (error) {
        if (newDirName) {
          await this.uploadQueueService.deleteFolders([newDirName]);
        }
        throw error;
      }
    }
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

    const dirName = page.media.path.substring(
      0,
      page.media.path.lastIndexOf('/'),
    );

    await this.repository.manager.transaction(async (manager) => {
      await this.repository.deleteByIdWithManager(manager, id);
      await this.repository.shiftOrdersDown(manager, story.id, order);
    });

    // Only delete files after successful DB commit
    await this.uploadQueueService.deleteFolders([dirName]);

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

  private validateOwnership(page: Page, userId: number) {
    if (page.story.author.id !== userId) {
      throw new ForbiddenException(
        'Only the story author can perform this action',
      );
    }
  }
}
