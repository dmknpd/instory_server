import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class CleanupQueueService {
  constructor(@InjectQueue('cleanup') private readonly queue: Queue) {}

  async deleteAvatar(path: string): Promise<void> {
    await this.queue.add('delete-avatar', path);
  }

  async deleteFolders(dirPaths: string[]): Promise<void> {
    await this.queue.add('delete-folders', dirPaths);
  }
}
