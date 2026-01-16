import { Injectable } from '@nestjs/common';

import { OnEvent } from '@nestjs/event-emitter';
import { AVATAR_UPDATED_EVENT } from 'src/user/events/user-emitter.service';
import { UploadService } from '../services/upload.service';

@Injectable()
export class UploadListenerService {
  constructor(private readonly uploadService: UploadService) {}

  @OnEvent(AVATAR_UPDATED_EVENT)
  public async handleAvatarUpdated(oldAvatarPath: string) {
    await this.uploadService.deleteFile(oldAvatarPath);
  }
}
