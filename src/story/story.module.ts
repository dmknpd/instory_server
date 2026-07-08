import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Story } from './entities/story.entity';
import { Page } from './entities/page.entity';
import { Media } from './entities/media.entity';
import { Comment } from './entities/comment.entity';
import { Like } from './entities/like.entity';
import { CommentLike } from './entities/comment-like.entity';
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
import { LikeController } from './controllers/like.controller';
import { CommentLikeController } from './controllers/comment-like.controller';
import { LikeRepository } from './repositories/like.repository';
import { CommentLikeRepository } from './repositories/comment-like.repository';
import { LikeService } from './services/like.service';
import { CommentLikeService } from './services/comment-like.service';
import { MediaProcessingProcessor } from './processors/media-processing.processor';
import { QueueModule } from 'src/queue/queue.module';
import { RedisCacheModule } from 'src/cache/cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Story, Page, Media, Comment, Like, CommentLike]),
    UploadModule,
    QueueModule,
    RedisCacheModule,
  ],
  controllers: [
    StoryController,
    PageController,
    CommentController,
    LikeController,
    CommentLikeController,
  ],
  providers: [
    StoryService,
    StoryRepository,
    PageService,
    PageRepository,
    MediaService,
    MediaRepository,
    CommentService,
    CommentRepository,
    LikeService,
    LikeRepository,
    CommentLikeService,
    CommentLikeRepository,
    MediaProcessingProcessor,
  ],
})
export class StoryModule {}
