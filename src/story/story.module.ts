import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Story } from './entities/story.entity';
import { Page } from './entities/page.entity';
import { Media } from './entities/media.entity';
import { Comment } from './entities/comment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Story, Page, Media, Comment])],
})
export class StoryModule {}
