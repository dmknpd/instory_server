import { Injectable } from '@nestjs/common';
import { PageRepository } from '../repositories/page.repository';

@Injectable()
export class PageService {
  constructor(private readonly repository: PageRepository) {}
}
