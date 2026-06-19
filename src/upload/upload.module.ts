import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { UploadService } from './services/upload.service';
import { S3Service } from './services/s3.service';
import { ThumbnailService } from './services/thumbnail.service';
import { SrcSetService } from './services/srcset.service';
import { memoryStorage } from 'multer';
import { UploadListenerService } from './events/upload-listener.service';

@Module({
  imports: [
    MulterModule.register({
      storage: memoryStorage(),
      limits: { fileSize: 1024 * 1024 * 20 },
    }),
  ],
  providers: [
    UploadService,
    S3Service,
    ThumbnailService,
    SrcSetService,
    UploadListenerService,
  ],
  exports: [UploadService, S3Service, ThumbnailService, SrcSetService],
})
export class UploadModule {}
