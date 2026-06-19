import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { CACHE_TTL } from 'src/cache/cache.constants';

import { StoryService } from '../services/story.service';
import {
  PaginatedSuccessResponse,
  SuccessResponse,
} from 'src/common/types/success-response';
import { CreateStoryDto } from '../dtos/story.dto';
import {
  StorageFileInterceptor,
  StorageFilesInterceptor,
} from 'src/upload/interceptors/storage-file.interceptor';
import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { MediaValidationPipe } from 'src/upload/pipe/media-validation.pipe';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Story } from '../entities/story.entity';
import { CreatePageDto } from '../dtos/page.dto';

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
  ): Promise<SuccessResponse> {
    await this.storyService.createStory(userId, dto, medias);

    return {
      message: 'Story created successfully',
    };
  }

  @Post(':id')
  @UseInterceptors(StorageFileInterceptor('media'))
  public async createStoryPage(
    @UploadedFile(new MediaValidationPipe())
    media: Express.Multer.File,
    @Param('id') id: number,
    @Body() dto: CreatePageDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.storyService.createStoryPage(userId, id, dto, media);

    return {
      message: 'Page created successfully',
    };
  }

  @Get()
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(CACHE_TTL.STORIES_LIST)
  public async getStoriesPaginated(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
    @Query('userId') userId?: number,
  ): Promise<PaginatedSuccessResponse<Story[]>> {
    const skip = (page - 1) * limit;

    const [stories, total] = await this.storyService.getStoriesPaginated(
      skip,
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

  @Get(':id')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(CACHE_TTL.STORY_DETAIL)
  public async getStory(
    @Param('id') id: number,
  ): Promise<SuccessResponse<Story>> {
    const story = await this.storyService.getStoryWithDetails(id);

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
