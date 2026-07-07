import {
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/user/auth/guards/jwt-auth.guard';
import { StorageFileInterceptor } from 'src/upload/interceptors/storage-file.interceptor';
import { MediaValidationPipe } from 'src/upload/pipe/media-validation.pipe';
import { MEDIA_MAX_SIZE_MB } from 'src/upload/media.constants';
import { AiService } from './services/ai.service';
import { SuccessResponse } from 'src/common/types/success-response';

@Controller('stories')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate-description')
  @UseInterceptors(StorageFileInterceptor('image'))
  public async generateDescription(
    @UploadedFile(
      new MediaValidationPipe(MEDIA_MAX_SIZE_MB, 'image', false, true),
    )
    image: Express.Multer.File,
  ): Promise<SuccessResponse<{ description: string }>> {
    const description = await this.aiService.generateDescription(image);

    return {
      message: 'Description generated successfully',
      data: { description },
    };
  }

  @Post('generate-title')
  @UseInterceptors(StorageFileInterceptor('image'))
  public async generateTitle(
    @UploadedFile(
      new MediaValidationPipe(MEDIA_MAX_SIZE_MB, 'image', false, true),
    )
    image: Express.Multer.File,
  ): Promise<SuccessResponse<{ title: string }>> {
    const title = await this.aiService.generateTitle(image);

    return {
      message: 'Title generated successfully',
      data: { title },
    };
  }
}
