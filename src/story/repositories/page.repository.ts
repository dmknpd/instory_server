import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Page } from '../entities/page.entity';

@Injectable()
export class PageRepository extends AbstractRepository<Page> {
  constructor(
    @InjectRepository(Page)
    repository: Repository<Page>,
  ) {
    super(repository);
  }
}
