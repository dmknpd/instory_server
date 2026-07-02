import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

import { NotificationRepository } from '../repositories/notification.repository';
import { NOTIFICATION_TYPE_MAP } from '../notification.constants';
import { NotificationJobData } from 'src/queue/services/notification-queue.service';
import { WebSocketGatewayService } from 'src/websocket/websocket.gateway';

@Processor('notification')
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly wsGatewayService: WebSocketGatewayService,
  ) {
    super();
  }

  public async process(job: Job<NotificationJobData>): Promise<void> {
    switch (job.name) {
      case 'send-notification':
        await this.handleSendNotification(job.data);
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }

  private async handleSendNotification(
    data: NotificationJobData,
  ): Promise<void> {
    const notification = await this.notificationRepository.create({
      type: NOTIFICATION_TYPE_MAP[data.type],
      recipient: { id: data.recipientId },
      actor: { id: data.actorId },
      story: { id: data.storyId },
    });

    const saved = await this.notificationRepository.findByIdWithActor(
      notification.id,
    );

    if (saved) {
      this.wsGatewayService.sendNotification(data.recipientId, saved);
    }

    this.logger.log(
      `Notification sent to user ${data.recipientId}: ${data.type} from ${data.actorId} on story ${data.storyId}`,
    );
  }
}
