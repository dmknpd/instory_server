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
import { MediaEmitterService } from '../events/media-emitter.service';
import { UploadService } from 'src/upload/services/upload.service';
import { MediaService } from './media.service';
import { Page } from '../entities/page.entity';

@Injectable()
export class PageService {
  constructor(
    private readonly repository: PageRepository,
    private readonly mediaService: MediaService,
    private readonly uploadService: UploadService,
    private readonly mediaEmitter: MediaEmitterService,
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
    } else {
      const uploadedPath: string[] = [];

      try {
        await this.repository.manager.transaction(async (manager) => {
          const oldPath = page.media.path;
          const oldMediaId = page.media.id;

          const newPath = await this.uploadService.saveMedia(mediaFile, userId);
          uploadedPath.push(newPath);
          const newType = this.mediaService.getMediaType(mediaFile);

          const newMedia = await this.mediaService.createMediaWithManager(
            manager,
            newPath,
            newType,
          );

          await this.updatePageWithManager(manager, id, {
            ...dto,
            media: newMedia,
          });

          await this.mediaService.deleteMediaWithManager(manager, oldMediaId);

          this.mediaEmitter.emitMediaDeleteFiles([oldPath]);
        });
      } catch (error) {
        if (uploadedPath.length > 0) {
          this.mediaEmitter.emitMediaDeleteFiles(uploadedPath);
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

    const filePath = page.media.path;

    await this.repository.manager.transaction(async (manager) => {
      await this.repository.deleteByIdWithManager(manager, id);
      await this.repository.shiftOrdersDown(manager, story.id, order);
    });

    // Only delete files after successful DB commit
    this.mediaEmitter.emitMediaDeleteFiles([filePath]);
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
