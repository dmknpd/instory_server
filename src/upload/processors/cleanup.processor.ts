import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

import { UploadService } from '../services/upload.service';

@Processor('cleanup')
export class CleanupProcessor extends WorkerHost {
  private readonly logger = new Logger(CleanupProcessor.name);

  constructor(private readonly uploadService: UploadService) {
    super();
  }

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case 'delete-avatar':
        await this.uploadService.deleteFile(job.data as string);
        break;
      case 'delete-folders':
        await this.uploadService.deleteManyFolders(job.data as string[]);
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }
}
