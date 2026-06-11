import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Page } from '../entities/page.entity';
import { Media } from '../entities/media.entity';

@Injectable()
export class PageRepository extends AbstractRepository<Page> {
  constructor(
    @InjectRepository(Page)
    repository: Repository<Page>,
  ) {
    super(repository);
  }

  public async createPageWithManager(
    manager: EntityManager,
    data: {
      title: string;
      description?: string;
      order: number;
      media: Media;
    },
  ): Promise<Page> {
    const newPage = manager.create(Page, data);

    return manager.save(newPage);
  }

  public async updatePageWithManager(
    manager: EntityManager,
    id: number,
    data: {
      title?: string;
      description?: string;
      order?: number;
      media?: Media;
    },
  ): Promise<void> {
    await manager.update(Page, id, data);
  }
}
