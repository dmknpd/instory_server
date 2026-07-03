import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StoryRepository } from '../repositories/story.repository';
import { CreateStoryDto, UpdateStoryDto } from '../dtos/story.dto';
import { CreatePageDto } from '../dtos/page.dto';
import { EntityManager } from 'typeorm';
import { PageService } from './page.service';
import { MediaService } from './media.service';
import { UploadQueueService } from 'src/queue/services/upload-queue.service';
import { NotificationQueueService } from 'src/queue/services/notification-queue.service';
import { Story } from '../entities/story.entity';
import { CacheService } from 'src/cache/cache.service';
import { CacheKeys } from 'src/cache/cache-keys';
import { CACHE_TTL } from 'src/cache/cache.constants';
import { LikeService } from './like.service';

@Injectable()
export class StoryService {
  constructor(
    private readonly repository: StoryRepository,
    private readonly pageService: PageService,
    private readonly mediaService: MediaService,
    private readonly uploadQueueService: UploadQueueService,
    private readonly cacheService: CacheService,
    private readonly likeService: LikeService,
    private readonly notificationQueueService: NotificationQueueService,
  ) {}

  public async createStory(
    userId: number,
    dto: CreateStoryDto,
    mediaFiles: Express.Multer.File[],
  ) {
    const { pages: pagesDto, isDraft, parentId } = dto;
    const uploadedDirNames: string[] = [];

    try {
      const story = await this.repository.manager.transaction(
        async (manager) => {
          const story = await this.createStoryWithManager(
            manager,
            userId,
            isDraft,
            parentId,
          );

          const uploadedMedia = await Promise.all(
            mediaFiles.map((file) =>
              this.mediaService.createMediaWithFile(manager, file, userId),
            ),
          );

          uploadedMedia.forEach(({ dirName }) =>
            uploadedDirNames.push(dirName),
          );

          await Promise.all(
            uploadedMedia.map(({ media }, index) => {
              const { title, order, description } = pagesDto[index];
              return this.pageService.createPageWithManager(manager, story.id, {
                title,
                order,
                description,
                media,
              });
            }),
          );

          return story;
        },
      );

      await this.invalidateStoryList();

      if (isDraft) {
        await this.invalidateDraftList(userId);
      }

      if (parentId) {
        await this.invalidateStory(parentId);

        const parentStory = await this.repository.findOneById(parentId, [
          'author',
        ]);

        if (parentStory && parentStory.author.id !== userId) {
          await this.notificationQueueService.addStoryReplyNotification(
            parentStory.author.id,
            userId,
            story.id,
          );
        }
      }

      return story;
    } catch (error) {
      if (uploadedDirNames.length > 0) {
        await this.uploadQueueService.deleteFolders(uploadedDirNames);
      }
      throw error;
    }
  }

  public async createStoryPage(
    userId: number,
    storyId: number,
    dto: CreatePageDto,
    mediaFile: Express.Multer.File,
  ) {
    const story = await this.getByIdOrThrow(storyId, ['author']);
    this.validateOwnership(story, userId);

    let uploadedDirName: string | undefined;

    try {
      const page = await this.repository.manager.transaction(
        async (manager) => {
          const { media, dirName } =
            await this.mediaService.createMediaWithFile(
              manager,
              mediaFile,
              userId,
            );

          uploadedDirName = dirName;

          return this.pageService.createPageWithManager(manager, storyId, {
            title: dto.title,
            order: dto.order,
            description: dto.description,
            media,
          });
        },
      );

      await this.invalidateStory(storyId);

      return page;
    } catch (error) {
      if (uploadedDirName) {
        await this.uploadQueueService.deleteFolders([uploadedDirName]);
      }
      throw error;
    }
  }

  public async updateStory(
    userId: number,
    storyId: number,
    dto: UpdateStoryDto,
    mediaFiles: Express.Multer.File[],
  ) {
    const story = await this.getByIdOrThrow(storyId, [
      'author',
      'pages',
      'pages.media',
    ]);
    this.validateOwnership(story, userId);

    const { pages: pagesDto, isDraft } = dto;

    // --- Pre-validation ---
    if (!pagesDto || pagesDto.length === 0) {
      throw new BadRequestException('Pages array must not be empty');
    }

    const replaceMediaCount = pagesDto.filter((p) => p.replaceMedia).length;
    if (replaceMediaCount !== mediaFiles.length) {
      throw new BadRequestException(
        `Expected ${replaceMediaCount} media files but got ${mediaFiles.length}`,
      );
    }

    const newPagesWithoutMedia = pagesDto.filter(
      (p) => !p.id && !p.replaceMedia,
    );
    if (newPagesWithoutMedia.length > 0) {
      throw new BadRequestException('New pages must have replaceMedia: true');
    }

    // Identify pages to delete (exist in DB but not in incoming array)
    const existingIds = story.pages.map((p) => p.id);
    const incomingIds = pagesDto.filter((p) => p.id).map((p) => p.id!);
    const idsToDelete = existingIds.filter((id) => !incomingIds.includes(id));

    if (idsToDelete.length >= story.pages.length) {
      throw new BadRequestException('Cannot delete all pages of a story');
    }

    // Ensure all incoming IDs actually belong to this story
    for (const id of incomingIds) {
      if (!existingIds.includes(id)) {
        throw new NotFoundException(
          `Page with id ${id} not found in this story`,
        );
      }
    }

    const uploadedDirNames: string[] = [];
    const oldDirNames: string[] = [];

    try {
      await this.repository.manager.transaction(async (manager) => {
        let fileIndex = 0;

        // Process incoming pages in array order
        for (let i = 0; i < pagesDto.length; i++) {
          const pageDto = pagesDto[i];
          const order = i + 1; // renumber sequentially

          if (pageDto.id) {
            // --- Update existing page ---
            const page = story.pages.find((p) => p.id === pageDto.id)!;

            if (pageDto.replaceMedia) {
              const oldPath = page.media.path;
              oldDirNames.push(oldPath.substring(0, oldPath.lastIndexOf('/')));

              const { media: newMedia, dirName } =
                await this.mediaService.createMediaWithFile(
                  manager,
                  mediaFiles[fileIndex++],
                  userId,
                );
              uploadedDirNames.push(dirName);

              await this.pageService.updatePageWithManager(
                manager,
                pageDto.id,
                {
                  title: pageDto.title,
                  description: pageDto.description,
                  order,
                  media: newMedia,
                },
              );

              await this.mediaService.deleteMediaWithManager(
                manager,
                page.media.id,
              );
            } else {
              // Keep existing media
              await this.pageService.updatePageWithManager(
                manager,
                pageDto.id,
                {
                  title: pageDto.title,
                  description: pageDto.description,
                  order,
                },
              );
            }
          } else {
            // --- Create new page ---
            const { media: newMedia, dirName } =
              await this.mediaService.createMediaWithFile(
                manager,
                mediaFiles[fileIndex++],
                userId,
              );
            uploadedDirNames.push(dirName);

            await this.pageService.createPageWithManager(manager, storyId, {
              title: pageDto.title!,
              order,
              description: pageDto.description,
              media: newMedia,
            });
          }
        }

        // Delete removed pages
        for (const id of idsToDelete) {
          const page = story.pages.find((p) => p.id === id)!;
          oldDirNames.push(
            page.media.path.substring(0, page.media.path.lastIndexOf('/')),
          );
          await this.pageService.deletePageWithManager(manager, id);
        }

        // Update story-level fields
        if (isDraft !== undefined) {
          await manager.update(Story, storyId, { isDraft });
        }
      });

      // Clean up old media folders (outside transaction — safe to fire-and-forget)
      if (oldDirNames.length > 0) {
        await this.uploadQueueService.deleteFolders(oldDirNames);
      }

      await this.invalidateStory(storyId);
      await this.invalidateStoryList();

      if (isDraft !== undefined) {
        await this.invalidateDraftList(userId);
      }
    } catch (error) {
      // Clean up newly uploaded folders on failure
      if (uploadedDirNames.length > 0) {
        await this.uploadQueueService.deleteFolders(uploadedDirNames);
      }
      throw error;
    }
  }

  public async getStoriesPaginated(
    page: number,
    limit: number,
    order?: 'ASC' | 'DESC',
    userId?: number,
  ): Promise<[Story[], number]> {
    const skip = (page - 1) * limit;

    const { data } = await this.cacheService.wrap<[Story[], number]>(
      CacheKeys.storyList(page, limit, order, userId),
      () => this.repository.findStoriesPaginated(skip, limit, order, userId),
      CACHE_TTL.SHORT,
    );

    return data;
  }

  public async getUserDraftsPaginated(
    userId: number,
    page: number,
    limit: number,
    order?: 'ASC' | 'DESC',
  ): Promise<[Story[], number]> {
    const skip = (page - 1) * limit;

    const { data } = await this.cacheService.wrap<[Story[], number]>(
      CacheKeys.storyDraftList(userId, page, limit, order),
      () =>
        this.repository.findDraftsByUserPaginated(userId, skip, limit, order),
      CACHE_TTL.SHORT,
    );

    return data;
  }

  public getById(id: number) {
    return this.repository.findOneById(id);
  }

  public async getByIdOrThrow(id: number, relations?: string[]) {
    const story = await this.repository.findOneById(id, relations);

    if (!story) {
      throw new NotFoundException('Story not found');
    }

    return story;
  }

  public async getLikedStoriesPaginated(
    userId: number,
    page: number,
    limit: number,
    order?: 'ASC' | 'DESC',
  ): Promise<[Story[], number]> {
    const skip = (page - 1) * limit;

    const { data } = await this.cacheService.wrap<[Story[], number]>(
      CacheKeys.storyLikedList(userId, page, limit, order),
      () =>
        this.repository.findLikedStoriesPaginated(userId, skip, limit, order),
      CACHE_TTL.SHORT,
    );

    return data;
  }

  public async getPopularStoriesPaginated(
    page: number,
    limit: number,
    order?: 'ASC' | 'DESC',
  ): Promise<[Story[], number]> {
    const skip = (page - 1) * limit;

    const { data } = await this.cacheService.wrap<[Story[], number]>(
      CacheKeys.storyPopularList(page, limit, order),
      () => this.repository.findPopularStoriesPaginated(skip, limit, order),
      CACHE_TTL.SHORT,
    );

    return data;
  }

  public async getStoryWithDetails(id: number, userId?: number) {
    const { data: story } = await this.cacheService.wrap<Story>(
      CacheKeys.storyDetail(id),
      async () => {
        const found = await this.repository.findStoryWithDetails(id);

        if (!found) {
          throw new NotFoundException('Story not found');
        }

        return found;
      },
      CACHE_TTL.MEDIUM,
    );

    if (story.isDraft && story.author.id !== userId) {
      throw new ForbiddenException('Only the story author can view this draft');
    }

    const isLiked = userId
      ? await this.likeService.isLikedByUser(userId, id)
      : false;

    return { ...story, isLiked };
  }

  public async deleteById(id: number, userId: number) {
    const story = await this.getByIdOrThrow(id, [
      'author',
      'pages',
      'pages.media',
    ]);

    this.validateOwnership(story, userId);

    const dirNames = story.pages.map((page) =>
      page.media.path.substring(0, page.media.path.lastIndexOf('/')),
    );

    await this.uploadQueueService.deleteFolders(dirNames);

    await this.repository.deleteById(id);

    await this.invalidateStory(id);
    await this.invalidateStoryList();

    if (story.isDraft) {
      await this.invalidateDraftList(userId);
    }
  }

  public createStoryWithManager(
    manager: EntityManager,
    userId: number,
    isDraft?: boolean,
    parentId?: number,
  ) {
    return this.repository.createStoryWithManager(
      manager,
      userId,
      isDraft,
      parentId,
    );
  }

  private validateOwnership(story: Story, userId: number) {
    if (story.author.id !== userId) {
      throw new ForbiddenException(
        'Only the story author can perform this action',
      );
    }
  }

  private async invalidateStoryList(): Promise<void> {
    await this.cacheService.delByPattern('stories:list:*');
  }

  private async invalidateDraftList(userId: number): Promise<void> {
    await this.cacheService.delByPattern(`stories:drafts:u${userId}:*`);
  }

  private async invalidateStory(storyId: number): Promise<void> {
    await this.cacheService.del(CacheKeys.storyDetail(storyId));
  }
}
