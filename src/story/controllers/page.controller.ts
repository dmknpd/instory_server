import {
  Body,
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

@Controller('pages')
@UseGuards(JwtAuthGuard)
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
    await this.pageService.updatePage(userId, id, dto, media);
    return { message: 'Page updated successfully' };
  }

  @Delete(':id')
  public async delete(@Param('id') id: number): Promise<SuccessResponse> {
    await this.pageService.deleteById(id);
    return { message: 'Page deleted successfully' };
  }
}
