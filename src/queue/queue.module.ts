import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';

import { MailQueueService } from './services/mail-queue.service';
import { CleanupQueueService } from './services/cleanup-queue.service';
import { NotificationQueueService } from './services/notification-queue.service';
import { MediaProcessingQueueService } from './services/media-processing-queue.service';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.getOrThrow<string>('REDIS_HOST'),
          port: Number(config.getOrThrow<number>('REDIS_PORT')),
          ...(config.get<string>('REDIS_TLS') === 'true' && { tls: {} }),
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 50,
          removeOnFail: 100,
        },
      }),
    }),
    BullModule.registerQueue(
      { name: 'mail' },
      { name: 'cleanup' },
      { name: 'notification' },
      { name: 'media-processing' },
    ),
  ],
  providers: [
    MailQueueService,
    CleanupQueueService,
    NotificationQueueService,
    MediaProcessingQueueService,
  ],
  exports: [
    BullModule,
    MailQueueService,
    CleanupQueueService,
    NotificationQueueService,
    MediaProcessingQueueService,
  ],
})
export class QueueModule {}
