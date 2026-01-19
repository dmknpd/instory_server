import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { PageRepository } from '../repositories/page.repository';
import { Media } from '../entities/media.entity';
import { UpdatePageDto } from '../dtos/page.dto';
import { MediaEmitterService } from '../events/media-emitter.service';

@Injectable()
export class PageService {
  constructor(
    private readonly repository: PageRepository,
    private readonly mediaEmitter: MediaEmitterService,
  ) {}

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

  public async getByIdOrThrow(id: number, relations?: string[]) {
    const page = await this.repository.findOneById(id, relations);

    if (!page) {
      throw new NotFoundException('Page not found');
    }

    return page;
  }

  public async update(id: number, dto: UpdatePageDto) {
    await this.repository.update(id, dto);
  }

  public async deleteById(id: number) {
    const page = await this.getByIdOrThrow(id, ['media']);

    const filePath = page.media.path;

    this.mediaEmitter.emitMediaDeleteFiles([filePath]);

    await this.repository.deleteById(id);
  }
}
