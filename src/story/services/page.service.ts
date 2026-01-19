import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { PageRepository } from '../repositories/page.repository';
import { Media } from '../entities/media.entity';
import { UpdatePageDto } from '../dtos/page.dto';

@Injectable()
export class PageService {
  constructor(private readonly repository: PageRepository) {}

  public createPageWithManager(
    manager: EntityManager,
    data: {
      title: string;
      description?: string;
      order: number;
      media: Media;
    },
  ) {
    return this.repository.createPageWithManager(manager, data);
  }

  public async update(id: number, dto: UpdatePageDto) {
    await this.repository.update(id, dto);
  }

  public async deleteById(id: number) {
    await this.repository.deleteById(id);
  }
}
