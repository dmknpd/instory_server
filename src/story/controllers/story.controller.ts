import { Controller } from '@nestjs/common';

import { StoryService } from '../services/story.service';

@Controller('stories')
export class StoryController {
  constructor(private readonly storyService: StoryService) {}
}
