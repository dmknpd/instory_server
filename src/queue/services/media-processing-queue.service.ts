import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

export interface GenerateMediaJob {
  mediaId: number;
}

@Injectable()
export class MediaProcessingQueueService {
  constructor(@InjectQueue('media-processing') private readonly queue: Queue) {}

  async addMediaProcessing(job: GenerateMediaJob): Promise<void> {
    await this.queue.add('process-media', job);
  }

  async addDelayedMediaProcessing(job: GenerateMediaJob): Promise<void> {
    await this.queue.add('process-media', job, {
      delay: 15 * 60 * 1000, // 15 minutes
      attempts: 1,
    });
  }
}
