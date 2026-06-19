import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import { User } from 'src/user/entities/user.entity';

@Injectable()
export class MailQueueService {
  constructor(@InjectQueue('mail') private readonly queue: Queue) {}

  async sendVerification(user: User, token: string): Promise<void> {
    await this.queue.add('send-verification', { user, token });
  }

  async sendPasswordReset(user: User, token: string): Promise<void> {
    await this.queue.add('send-password-reset', { user, token });
  }
}
