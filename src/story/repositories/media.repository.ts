import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AbstractRepository } from 'src/common/repositories/abstract.repository';
import { Media } from '../entities/media.entity';

@Injectable()
export class MediaRepository extends AbstractRepository<Media> {
  constructor(
    @InjectRepository(Media)
    repository: Repository<Media>,
  ) {
    super(repository);
  }
}
