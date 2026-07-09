import { Module } from '@nestjs/common';
import { AiModule } from './ai/ai.module';
import { QueueModule } from './queue/queue.module';
import { ConfigModule } from '@nestjs/config';

import { DatabaseModule } from './database/database.module';
import { GlobalValidationPipe } from './common/pipes/global-validation.pipe';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AllExceptionFilter } from './common/filters/all-exception.filter';
import { UserModule } from './user/user.module';
import { AuthModule } from './user/auth/auth.module';
import { MailModule } from './mail/mail.module';
import { UploadModule } from './upload/upload.module';
import { StoryModule } from './story/story.module';
import { RedisCacheModule } from './cache/cache.module';
import { HealthModule } from './health/health.module';
import { WebSocketModule } from './websocket/websocket.module';
import { NotificationModule } from './notification/notification.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    QueueModule,
    DatabaseModule,
    AiModule,
    UserModule,
    AuthModule,
    StoryModule,
    MailModule,
    RedisCacheModule,
    HealthModule,
    UploadModule,
    WebSocketModule,
    NotificationModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: GlobalValidationPipe,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionFilter,
    },
  ],
})
export class AppModule {}
