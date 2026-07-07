import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

import { S3Service } from '../../upload/services/s3.service';
import { UploadService } from '../../upload/services/upload.service';
import { ThumbnailService } from '../../upload/services/thumbnail.service';
import { SrcSetService } from '../../upload/services/srcset.service';
import { MediaService } from '../services/media.service';
import { MediaProcessingQueueService } from '../../queue/services/media-processing-queue.service';
import { Media, MediaType } from '../entities/media.entity';
import { GenerateMediaJob } from '../../queue/services/media-processing-queue.service';

const MEDIA_TYPE_LABEL: Record<MediaType, string> = {
  [MediaType.IMAGE]: 'image',
  [MediaType.VIDEO]: 'video',
  [MediaType.GIF]: 'gif',
};

interface SrcSetVariant {
  buffer: Buffer;
  width: number;
}

@Processor('media-processing')
export class MediaProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(MediaProcessingProcessor.name);

  private isGenerationError = false;
  private uploadedKeys: string[] = [];

  constructor(
    private readonly s3Service: S3Service,
    private readonly uploadService: UploadService,
    private readonly thumbnailService: ThumbnailService,
    private readonly srcSetService: SrcSetService,
    private readonly mediaService: MediaService,
    private readonly mediaProcessingQueue: MediaProcessingQueueService,
  ) {
    super();
  }

  async process(job: Job<GenerateMediaJob>): Promise<void> {
    const { mediaId } = job.data;
    const media = await this.mediaService.getByIdOrThrow(mediaId);

    this.logger.log(
      `Processing media ${mediaId} (${MEDIA_TYPE_LABEL[media.type]}) — attempt ${job.attemptsMade}`,
    );

    this.isGenerationError = false;
    this.uploadedKeys = [];

    try {
      await this.processMedia(media);
    } catch (error) {
      await this.handleError(job, mediaId, error);
    }
  }

  // Pipeline

  private async processMedia(media: Media): Promise<void> {
    const originalBuffer = await this.downloadOriginal(media);

    // Thumbnail
    const thumbBuffer = await this.generateThumbnail(media, originalBuffer);
    const thumbnailKey = await this.uploadThumbnail(media, thumbBuffer);

    // SrcSet (images only)
    let srcSet: string | undefined;

    if (media.type === MediaType.IMAGE) {
      const variants = await this.generateSrcSetVariants(media, originalBuffer);
      srcSet = await this.uploadSrcSet(media, variants);
    }

    await this.mediaService.updateMedia(media.id, {
      thumbnail: thumbnailKey,
      srcSet,
    });

    const hasSrcSet = media.type === MediaType.IMAGE;

    this.logger.log(
      `Media ${media.id} processed: thumbnail${hasSrcSet ? ' + srcSet variants' : ''}`,
    );
  }

  // Download

  private async downloadOriginal(media: Media): Promise<Buffer> {
    return this.s3Service.download(media.path);
  }

  // Thumbnail

  private async generateThumbnail(
    media: Media,
    originalBuffer: Buffer,
  ): Promise<Buffer> {
    try {
      const { buffer } = await this.thumbnailService.generateThumbnail(
        originalBuffer,
        media.type,
      );

      return buffer;
    } catch {
      this.isGenerationError = true;

      throw new Error('Failed to generate thumbnail');
    }
  }

  private async uploadThumbnail(
    media: Media,
    thumbBuffer: Buffer,
  ): Promise<string> {
    const { key } = await this.uploadService.saveThumbnail(
      media.dirName,
      thumbBuffer,
    );

    this.uploadedKeys.push(key);

    return key;
  }

  // SrcSet

  private async generateSrcSetVariants(
    media: Media,
    originalBuffer: Buffer,
  ): Promise<SrcSetVariant[]> {
    try {
      const { variants } = await this.srcSetService.generateSrcSet(
        originalBuffer,
        media.dirName,
      );

      return variants.map((v) => ({ buffer: v.buffer, width: v.width }));
    } catch {
      this.isGenerationError = true;

      throw new Error('Failed to generate srcSet variants');
    }
  }

  private async uploadSrcSet(
    media: Media,
    variants: SrcSetVariant[],
  ): Promise<string> {
    const result = await this.uploadService.saveSrcSet(media.dirName, variants);

    this.uploadedKeys.push(...result.keys);

    return result.srcSet;
  }

  // Error handling

  private async handleError(
    job: Job<GenerateMediaJob>,
    mediaId: number,
    error: unknown,
  ): Promise<void> {
    await this.cleanupPartialUploads();

    const isLastAttempt = job.attemptsMade >= (job.opts.attempts ?? 3);

    if (isLastAttempt) {
      await this.handleTerminalFailure(mediaId);
      return;
    }

    const message = error instanceof Error ? error.message : String(error);
    this.logger.warn(
      `Media ${mediaId} processing failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${message}`,
    );

    throw error;
  }

  private async cleanupPartialUploads(): Promise<void> {
    if (this.uploadedKeys.length === 0) {
      return;
    }

    await Promise.allSettled(
      this.uploadedKeys.map((key) => this.uploadService.deleteFile(key)),
    );
  }

  private async handleTerminalFailure(mediaId: number): Promise<void> {
    if (this.isGenerationError) {
      this.logger.warn(
        `Media ${mediaId} generation failed (permanent), running cleanup`,
      );

      await this.mediaService.deleteWithCleanup(mediaId);
    } else {
      this.logger.warn(
        `Media ${mediaId} processing failed (transient), scheduling delayed retry in 15 min`,
      );

      await this.mediaProcessingQueue.addDelayedMediaProcessing({ mediaId });
    }
  }
}
