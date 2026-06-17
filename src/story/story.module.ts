import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Story } from './entities/story.entity';
import { Page } from './entities/page.entity';
import { Media } from './entities/media.entity';
import { Comment } from './entities/comment.entity';
import { UploadModule } from 'src/upload/upload.module';
import { StoryService } from './services/story.service';
import { StoryRepository } from './repositories/story.repository';
import { PageService } from './services/page.service';
import { PageRepository } from './repositories/page.repository';
import { MediaService } from './services/media.service';
import { MediaRepository } from './repositories/media.repository';
import { StoryController } from './controllers/story.controller';
import { MediaEmitterService } from './events/media-emitter.service';
import { PageController } from './controllers/page.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Story, Page, Media, Comment]),
    UploadModule,
  ],
  controllers: [StoryController, PageController],
  providers: [
    StoryService,
    StoryRepository,
    PageService,
    PageRepository,
    MediaService,
    MediaRepository,
    MediaEmitterService,
  ],
})
export class StoryModule {}
