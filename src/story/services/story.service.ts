import { Injectable } from '@nestjs/common';
import { StoryRepository } from '../repositories/story.repository';

@Injectable()
export class StoryService {
  constructor(private readonly repository: StoryRepository) {}
}
