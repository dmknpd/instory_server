import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { MediaRepository } from '../repositories/media.repository';
import { Media, MediaType } from '../entities/media.entity';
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

  public async createMediaWithFile(
    manager: EntityManager,
    file: Express.Multer.File,
    userId: number,
  ): Promise<Media> {
    const type = this.getMediaType(file);

    const { originalKey, dirName } = await this.uploadService.saveOriginal(
      file,
      userId,
    );

    return this.repository.createMediaWithManager(
      manager,
      originalKey,
      dirName,
      type,
    );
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

  public async deleteById(id: number) {
    const media = await this.getByIdOrThrow(id);

    const dirName = media.dirName;

    await this.repository.deleteById(id);

    await this.cleanupQueueService.deleteFolders([dirName]);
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

  // --- Utils ---
  public getMediaType(file: Express.Multer.File): MediaType {
    if (file.mimetype.startsWith('image/')) return MediaType.IMAGE;

    if (file.mimetype.startsWith('video/')) return MediaType.VIDEO;

    throw new BadRequestException(`Unsupported media type: ${file.mimetype}`);
  }
}
