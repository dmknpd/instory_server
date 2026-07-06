import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

import { S3Service } from '../../upload/services/s3.service';
import { UploadService } from '../../upload/services/upload.service';
import { ThumbnailService } from '../../upload/services/thumbnail.service';
import { SrcSetService } from '../../upload/services/srcset.service';
import { MediaRepository } from '../repositories/media.repository';
import { MediaService } from '../services/media.service';
import { MediaType } from '../entities/media.entity';
import { GenerateMediaJob } from '../../queue/services/media-processing-queue.service';

@Processor('media-processing')
export class MediaProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(MediaProcessingProcessor.name);

  constructor(
    private readonly s3Service: S3Service,
    private readonly uploadService: UploadService,
    private readonly thumbnailService: ThumbnailService,
    private readonly srcSetService: SrcSetService,
    private readonly mediaRepo: MediaRepository,
    private readonly mediaService: MediaService,
  ) {
    super();
  }

  async process(job: Job<GenerateMediaJob>): Promise<void> {
    const { mediaId } = job.data;

    const media = await this.mediaRepo.findOneById(mediaId);

    if (!media) {
      this.logger.error(`Media ${mediaId} not found, skipping job`);
      return;
    }

    this.logger.log(
      `Processing media ${mediaId} (${media.type === MediaType.IMAGE ? 'image' : 'video'}) — attempt ${job.attemptsMade + 1}`,
    );

    const uploadedKeys: string[] = [];

    try {
      // 1. Download original from S3
      const originalBuffer = await this.s3Service.download(media.path);

      // 2. Generate + upload thumbnail
      const { buffer: thumbBuffer } =
        await this.thumbnailService.generateThumbnail(
          originalBuffer,
          media.path,
          media.type,
        );
      const { key: thumbnailKey } = await this.uploadService.saveThumbnail(
        media.dirName,
        thumbBuffer,
      );
      uploadedKeys.push(thumbnailKey);

      // 3. Generate + upload srcSet (images only)
      let srcSet: string | undefined;
      if (media.type === MediaType.IMAGE) {
        const { variants } = await this.srcSetService.generateSrcSet(
          originalBuffer,
          media.dirName,
        );

        const result = await this.uploadService.saveSrcSet(
          media.dirName,
          variants.map((v) => ({ buffer: v.buffer, width: v.width })),
        );

        srcSet = result.srcSet;
      }

      // 4. Update Media record
      await this.mediaService.updateMedia(mediaId, {
        thumbnail: thumbnailKey,
        srcSet,
      });

      this.logger.log(
        `Media ${mediaId} processed: thumbnail + srcSet variants`,
      );
    } catch (error) {
      // Cleanup partial uploads (only thumbnail/srcSet, NOT original)
      if (uploadedKeys.length > 0) {
        await Promise.allSettled(
          uploadedKeys.map((key) => this.uploadService.deleteFile(key)),
        );
      }

      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to process media ${mediaId}: ${message}`);
      throw error; // BullMQ will retry
    }
  }
}
