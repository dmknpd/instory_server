import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { MediaRepository } from '../repositories/media.repository';
import { Media, MediaType } from '../entities/media.entity';
import { UploadQueueService } from 'src/queue/services/upload-queue.service';
import { UploadService } from 'src/upload/services/upload.service';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly repository: MediaRepository,
    private readonly uploadService: UploadService,
    private readonly uploadQueueService: UploadQueueService,
  ) {}

  public async createMediaWithFile(
    manager: EntityManager,
    file: Express.Multer.File,
    userId: number,
  ): Promise<{ media: Media; dirName: string }> {
    const type = this.getMediaType(file);

    const { originalKey, thumbnailKey, srcSet, dirName } =
      await this.uploadService.saveMedia(file, userId, type);

    const media = await this.repository.createMediaWithManager(
      manager,
      originalKey,
      type,
      thumbnailKey,
      srcSet,
    );

    return { media, dirName };
  }

  public async createMediaWithManager(
    manager: EntityManager,
    path: string,
    type: MediaType,
    thumbnail: string,
  ) {
    return this.repository.createMediaWithManager(
      manager,
      path,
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

    // Extract dirName from key: "user-5/media/uuid/original.jpg" -> "user-5/media/uuid"
    const dirName = media.path.substring(0, media.path.lastIndexOf('/'));

    await this.repository.deleteById(id);

    await this.uploadQueueService.deleteFolders([dirName]);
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
