import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { MEDIA_MAX_SIZE_MB } from 'src/upload/media.constants';
import { PageService } from '../services/page.service';
import { StoryService } from '../services/story.service';
import { CreatePageDto } from '../dtos/page.dto';
import { SuccessResponse } from 'src/common/types/success-response';
import { StorageFileInterceptor } from 'src/upload/interceptors/storage-file.interceptor';
import { MediaValidationPipe } from 'src/upload/pipe/media-validation.pipe';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('stories/:storyId/pages')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PageController {
  constructor(
    private readonly pageService: PageService,
    private readonly storyService: StoryService,
  ) {}

  @Post()
  @UseInterceptors(StorageFileInterceptor('media'))
  public async create(
    @UploadedFile(new MediaValidationPipe(MEDIA_MAX_SIZE_MB, 'media'))
    media: Express.Multer.File,
    @Param('storyId') storyId: number,
    @Body() dto: CreatePageDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.storyService.createStoryPage(userId, storyId, dto, media);

    return { message: 'Page created successfully' };
  }

  @Delete(':id')
  public async delete(
    @Param('id') id: number,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.pageService.deleteById(id, userId);

    return { message: 'Page deleted successfully' };
  }
}
