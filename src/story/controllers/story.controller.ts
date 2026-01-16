import {
  Body,
  Controller,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { StoryService } from '../services/story.service';
import { SuccessResponse } from 'src/common/types/success-response';
import { CreateStoryDto } from '../dtos/story.dto';
import { StorageFilesInterceptor } from 'src/upload/interceptors/storage-file.interceptor';
import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { mediaValidationPipe } from 'src/upload/pipe/media-validation.pipe';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('stories')
export class StoryController {
  constructor(private readonly storyService: StoryService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(StorageFilesInterceptor('media'))
  public async createStory(
    @UploadedFiles(mediaValidationPipe(5))
    medias: Express.Multer.File[],
    @Body() dto: CreateStoryDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.storyService.createStory(userId, dto, medias);

    return {
      message: 'Story created successfully',
    };
  }
}
