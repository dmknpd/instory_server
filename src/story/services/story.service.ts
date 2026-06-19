import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StoryRepository } from '../repositories/story.repository';
import { CreateStoryDto } from '../dtos/story.dto';
import { CreatePageDto } from '../dtos/page.dto';
import { EntityManager } from 'typeorm';
import { PageService } from './page.service';
import { MediaService } from './media.service';
import { UploadQueueService } from 'src/queue/services/upload-queue.service';
import { Story } from '../entities/story.entity';

@Injectable()
export class StoryService {
  constructor(
    private readonly repository: StoryRepository,
    private readonly pageService: PageService,
    private readonly mediaService: MediaService,
    private readonly uploadQueueService: UploadQueueService,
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

      return page;
    } catch (error) {
      if (uploadedDirName) {
        await this.uploadQueueService.deleteFolders([uploadedDirName]);
      }
      throw error;
    }
  }

  public async getStoriesPaginated(
    skip: number,
    take: number,
    order?: 'ASC' | 'DESC',
    userId?: number,
  ): Promise<[Story[], number]> {
    return this.repository.findStoriesPaginated(skip, take, order, userId);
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

  public async getStoryWithDetails(id: number) {
    const story = await this.repository.findStoryWithDetails(id);

    if (!story) {
      throw new NotFoundException('Story not found');
    }

    return story;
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
}
