import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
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
import { CreateStoryDto } from '../dtos/story.dto';
import { StorageFilesInterceptor } from 'src/upload/interceptors/storage-file.interceptor';
import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { MediaValidationPipe } from 'src/upload/pipe/media-validation.pipe';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Story } from '../entities/story.entity';

@Controller('stories')
@UseInterceptors(ClassSerializerInterceptor)
export class StoryController {
  constructor(private readonly storyService: StoryService) {}

  @UseGuards(JwtAuthGuard)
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

  @UseGuards(JwtAuthGuard)
  @Get()
  public async getStoriesPaginated(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
  ): Promise<PaginatedSuccessResponse<Story[]>> {
    const skip = (page - 1) * limit;

    const [stories, total] = await this.storyService.getStoriesPaginated(
      skip,
      limit,
      sortDir,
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

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  public async getStory(
    @Param('id') id: number,
  ): Promise<SuccessResponse<Story>> {
    const story = await this.storyService.getStoryWithDetails(id);

    return {
      message: 'Story fetched successfully',
      data: story,
    };
  }

  @UseGuards(JwtAuthGuard)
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
