import { Injectable } from '@nestjs/common';

import { OnEvent } from '@nestjs/event-emitter';
import { AVATAR_UPDATED_EVENT } from 'src/user/events/user-emitter.service';
import { UploadService } from '../services/upload.service';
import { MEDIA_DELETE_FOLDERS } from 'src/story/events/media-emitter.service';

@Injectable()
export class UploadListenerService {
  constructor(private readonly uploadService: UploadService) {}

  @OnEvent(AVATAR_UPDATED_EVENT)
  public async handleAvatarUpdated(oldAvatarPath: string) {
    await this.uploadService.deleteFile(oldAvatarPath);
  }

  @OnEvent(MEDIA_DELETE_FOLDERS)
  public async handleMediaDeleteFolders(dirPaths: string[]) {
    await this.uploadService.deleteManyFolders(dirPaths);
  }
}
