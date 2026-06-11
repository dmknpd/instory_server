import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { MediaRepository } from '../repositories/media.repository';
import { MediaType } from '../entities/media.entity';
import { MediaEmitterService } from '../events/media-emitter.service';

@Injectable()
export class MediaService {
  constructor(
    private readonly repository: MediaRepository,
    private readonly mediaEmitter: MediaEmitterService,
  ) {}

  public async createMediaWithManager(
    manager: EntityManager,
    path: string,
    type: MediaType,
    thumbnail?: string,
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

    const filePath = media.path;

    this.mediaEmitter.emitMediaDeleteFiles([filePath]);

    await this.repository.deleteById(id);
  }

  public async deleteMediaWithManager(manager: EntityManager, id: number) {
    await this.repository.deleteMediaWithManager(manager, id);
  }

  // --- Utils ---
  public getMediaType(file: Express.Multer.File) {
    return file.mimetype.startsWith('image/')
      ? MediaType.IMAGE
      : MediaType.VIDEO;
  }
}
