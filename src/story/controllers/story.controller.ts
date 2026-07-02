import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { StoryService } from '../services/story.service';
import {
  PaginatedSuccessResponse,
  SuccessResponse,
} from 'src/common/types/success-response';
import { CreateStoryDto, UpdateStoryDto } from '../dtos/story.dto';
import { StorageFilesInterceptor } from 'src/upload/interceptors/storage-file.interceptor';
import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { MEDIA_MAX_SIZE_MB } from 'src/upload/media.constants';
import { MediaValidationPipe } from 'src/upload/pipe/media-validation.pipe';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Story } from '../entities/story.entity';

@Controller('stories')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class StoryController {
  constructor(private readonly storyService: StoryService) {}

  @Post()
  @UseInterceptors(StorageFilesInterceptor('media'))
  public async createStory(
    @UploadedFiles(new MediaValidationPipe())
    medias: Express.Multer.File[],
    @Body() dto: CreateStoryDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse<{ id: number }>> {
    const story = await this.storyService.createStory(userId, dto, medias);

    return {
      message: 'Story created successfully',
      data: { id: story.id },
    };
  }

  @Patch(':id')
  @UseInterceptors(StorageFilesInterceptor('media'))
  public async updateStory(
    @UploadedFiles(new MediaValidationPipe(MEDIA_MAX_SIZE_MB, 'media', true))
    medias: Express.Multer.File[],
    @Param('id') id: number,
    @Body() dto: UpdateStoryDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.storyService.updateStory(userId, id, dto, medias ?? []);

    return {
      message: 'Story updated successfully',
    };
  }

  @Get()
  public async getStoriesPaginated(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
    @Query('userId') userId?: number,
  ): Promise<PaginatedSuccessResponse<Story[]>> {
    const [stories, total] = await this.storyService.getStoriesPaginated(
      page,
      limit,
      sortDir,
      userId,
    );

    return {
      message: 'Stories fetched successfully',
      data: stories,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      },
    };
  }

  @Get('drafts')
  public async getUserDrafts(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
    @CurrentUser('id') userId: number,
  ): Promise<PaginatedSuccessResponse<Story[]>> {
    const [stories, total] = await this.storyService.getUserDraftsPaginated(
      userId,
      page,
      limit,
      sortDir,
    );

    return {
      message: 'Drafts fetched successfully',
      data: stories,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      },
    };
  }

  @Get('popular')
  public async getPopularStories(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
  ): Promise<PaginatedSuccessResponse<Story[]>> {
    const [stories, total] = await this.storyService.getPopularStoriesPaginated(
      page,
      limit,
      sortDir,
    );

    return {
      message: 'Popular stories fetched successfully',
      data: stories,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      },
    };
  }

  @Get('liked')
  public async getLikedStories(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
    @CurrentUser('id') userId: number,
  ): Promise<PaginatedSuccessResponse<Story[]>> {
    const [stories, total] = await this.storyService.getLikedStoriesPaginated(
      userId,
      page,
      limit,
      sortDir,
    );

    return {
      message: 'Liked stories fetched successfully',
      data: stories,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      },
    };
  }

  @Get(':id')
  public async getStory(
    @Param('id') id: number,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse<Story & { isLiked: boolean }>> {
    const story = await this.storyService.getStoryWithDetails(id, userId);

    return {
      message: 'Story fetched successfully',
      data: story,
    };
  }

  @Delete(':id')
  public async deleteStory(
    @Param('id') id: number,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.storyService.deleteById(id, userId);

    return {
      message: 'Story deleted successfully',
    };
  }
}
