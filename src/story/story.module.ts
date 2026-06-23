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
import { CommentService } from './services/comment.service';
import { CommentRepository } from './repositories/comment.repository';
import { StoryController } from './controllers/story.controller';
import { PageController } from './controllers/page.controller';
import { CommentController } from './controllers/comment.controller';
import { QueueModule } from 'src/queue/queue.module';
import { RedisCacheModule } from 'src/cache/cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Story, Page, Media, Comment]),
    UploadModule,
    QueueModule,
    RedisCacheModule,
  ],
  controllers: [StoryController, PageController, CommentController],
  providers: [
    StoryService,
    StoryRepository,
    PageService,
    PageRepository,
    MediaService,
    MediaRepository,
    CommentService,
    CommentRepository,
  ],
})
export class StoryModule {}
