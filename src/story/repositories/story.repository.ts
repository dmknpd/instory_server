import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Story } from '../entities/story.entity';

@Injectable()
export class StoryRepository extends AbstractRepository<Story> {
  constructor(
    @InjectRepository(Story)
    repository: Repository<Story>,
  ) {
    super(repository);
  }
}
