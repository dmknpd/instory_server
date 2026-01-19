import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { MediaRepository } from '../repositories/media.repository';
import { MediaType } from '../entities/media.entity';

@Injectable()
export class MediaService {
  constructor(private readonly repository: MediaRepository) {}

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

  public async deleteById(id: number) {
    await this.repository.deleteById(id);
  }

  // --- Utils ---
  public getMediaType(file: Express.Multer.File) {
    return file.mimetype.startsWith('image/')
      ? MediaType.IMAGE
      : MediaType.VIDEO;
  }
}
