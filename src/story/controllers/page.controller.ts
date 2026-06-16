import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Param,
  Patch,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { PageService } from '../services/page.service';
import { UpdatePageDto } from '../dtos/page.dto';
import { SuccessResponse } from 'src/common/types/success-response';
import { StorageFileInterceptor } from 'src/upload/interceptors/storage-file.interceptor';
import { MediaValidationPipe } from 'src/upload/pipe/media-validation.pipe';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('stories/:storyId/pages')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PageController {
  constructor(private readonly pageService: PageService) {}

  @Patch(':id')
  @UseInterceptors(StorageFileInterceptor('media'))
  public async update(
    @UploadedFile(new MediaValidationPipe(5, 'media', true))
    media: Express.Multer.File,
    @Param('id') id: number,
    @Body() dto: UpdatePageDto,
    @CurrentUser('id') userId: number,
  ): Promise<SuccessResponse> {
    await this.pageService.updatePage(id, dto, media, userId);

    return { message: 'Page updated successfully' };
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
