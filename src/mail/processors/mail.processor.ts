import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

import { MailService } from '../services/mail.service';
import { User } from 'src/user/entities/user.entity';

interface MailJobData {
  user: User;
  token: string;
}

@Processor('mail')
export class MailProcessor extends WorkerHost {
  private readonly logger = new Logger(MailProcessor.name);

  constructor(private readonly mailService: MailService) {
    super();
  }

  async process(job: Job<MailJobData>): Promise<void> {
    switch (job.name) {
      case 'send-verification':
        await this.mailService.sendVerificationEmail(
          job.data.user,
          job.data.token,
        );
        break;
      case 'send-password-reset':
        await this.mailService.sendPasswordResetEmail(
          job.data.user,
          job.data.token,
        );
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }
}
