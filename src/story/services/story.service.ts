import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StoryRepository } from '../repositories/story.repository';
import { CreateStoryDto } from '../dtos/story.dto';
import { CreatePageDto } from '../dtos/page.dto';
import { UploadService } from 'src/upload/services/upload.service';
import { EntityManager } from 'typeorm';
import { PageService } from './page.service';
import { MediaService } from './media.service';
import { MediaEmitterService } from '../events/media-emitter.service';
import { Story } from '../entities/story.entity';

@Injectable()
export class StoryService {
  constructor(
    private readonly repository: StoryRepository,
    private readonly pageService: PageService,
    private readonly mediaService: MediaService,
    private readonly uploadService: UploadService,
    private readonly mediaEmitter: MediaEmitterService,
  ) {}

  public async createStory(
    userId: number,
    dto: CreateStoryDto,
    mediaFiles: Express.Multer.File[],
  ) {
    const uploadedPaths: string[] = [];
    const { pages: pagesDto, isDraft, parentId } = dto;

    try {
      const uploadedMediaData = await Promise.all(
        pagesDto.map(async (pageDto, index) => {
          const file = mediaFiles[index];

          const path = await this.uploadService.saveMedia(file, userId);
          uploadedPaths.push(path);

          const type = this.mediaService.getMediaType(file);

          return { path, type, pageDto };
        }),
      );

      const story = await this.repository.manager.transaction(
        async (manager) => {
          const story = await this.createStoryWithManager(
            manager,
            userId,
            isDraft,
            parentId,
          );

          await Promise.all(
            uploadedMediaData.map(async ({ path, type, pageDto }) => {
              const media = await this.mediaService.createMediaWithManager(
                manager,
                path,
                type,
              );

              const { title, order, description } = pageDto;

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
      if (uploadedPaths.length > 0) {
        this.mediaEmitter.emitMediaDeleteFiles(uploadedPaths);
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

    const uploadedPaths: string[] = [];

    try {
      const path = await this.uploadService.saveMedia(mediaFile, userId);
      uploadedPaths.push(path);

      const type = this.mediaService.getMediaType(mediaFile);

      const page = await this.repository.manager.transaction(
        async (manager) => {
          const media = await this.mediaService.createMediaWithManager(
            manager,
            path,
            type,
          );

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
      if (uploadedPaths.length > 0) {
        this.mediaEmitter.emitMediaDeleteFiles(uploadedPaths);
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

    const filePaths = story.pages.map((page) => page.media.path);

    this.mediaEmitter.emitMediaDeleteFiles(filePaths);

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
