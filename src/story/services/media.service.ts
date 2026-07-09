import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { MediaRepository } from '../repositories/media.repository';
import { MediaType } from '../entities/media.entity';
import { CleanupQueueService } from 'src/queue/services/cleanup-queue.service';
import { UploadService } from 'src/upload/services/upload.service';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly repository: MediaRepository,
    private readonly uploadService: UploadService,
    private readonly cleanupQueueService: CleanupQueueService,
  ) {}

  public async uploadFileToS3(
    file: Express.Multer.File,
    userId: number,
  ): Promise<{ path: string; dirName: string; type: MediaType }> {
    const type = this.getMediaType(file);

    const { key, dirName } = await this.uploadService.saveOriginal(
      file,
      userId,
    );

    this.logger.log(`Uploaded to S3: ${dirName}`);

    return { path: key, dirName, type };
  }

  public async createMedia(path: string, dirName: string, type: MediaType) {
    return this.repository.create({ path, dirName, type });
  }

  public async createMediaWithManager(
    manager: EntityManager,
    path: string,
    dirName: string,
    type: MediaType,
    thumbnail?: string,
  ) {
    return this.repository.createMediaWithManager(
      manager,
      path,
      dirName,
      type,
      thumbnail,
    );
  }

  public async getByIdOrThrow(id: number, relations?: string[]) {
    const media = await this.repository.findOneById(id, relations);

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }

  public async updateMedia(
    id: number,
    data: { thumbnail?: string; srcSet?: string },
  ) {
    return this.repository.update(id, data);
  }

  public async deleteMediaWithManager(manager: EntityManager, id: number) {
    await this.repository.deleteMediaWithManager(manager, id);
  }

  public async deleteWithCleanup(mediaId: number): Promise<void> {
    const media = await this.getByIdOrThrow(mediaId);

    await this.cleanupQueueService.deleteFolders([media.dirName]);
    await this.repository.deleteById(mediaId);

    this.logger.warn(
      `Media ${mediaId} permanently failed (dir: ${media.dirName}), cleaned up`,
    );
  }

  // --- Utils ---
  public getMediaType(file: Express.Multer.File): MediaType {
    if (file.mimetype === 'image/gif') return MediaType.GIF;

    if (file.mimetype.startsWith('image/')) return MediaType.IMAGE;

    if (file.mimetype.startsWith('video/')) return MediaType.VIDEO;

    throw new BadRequestException(`Unsupported media type: ${file.mimetype}`);
  }
}
