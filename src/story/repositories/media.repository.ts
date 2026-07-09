import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Media, MediaType } from '../entities/media.entity';

@Injectable()
export class MediaRepository extends AbstractRepository<Media> {
  constructor(
    @InjectRepository(Media)
    repository: Repository<Media>,
  ) {
    super(repository);
  }

  public async createMediaWithManager(
    manager: EntityManager,
    path: string,
    dirName: string,
    type: MediaType,
    thumbnail?: string,
    srcSet?: string,
  ): Promise<Media> {
    const newMedia = manager.create(Media, {
      path,
      dirName,
      type,
      thumbnail,
      srcSet,
    });

    return manager.save(newMedia);
  }

  public async deleteMediaWithManager(
    manager: EntityManager,
    id: number,
  ): Promise<void> {
    await manager.delete(Media, id);
  }
}
