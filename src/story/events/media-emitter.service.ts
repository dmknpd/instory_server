import { Injectable } from '@nestjs/common';

import { EventEmitter2 } from '@nestjs/event-emitter';

export const MEDIA_DELETE_FOLDERS = 'media.delete-folders';

@Injectable()
export class MediaEmitterService {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  public emitMediaDeleteFolders(dirPaths: string[]) {
    this.eventEmitter.emit(MEDIA_DELETE_FOLDERS, dirPaths);
  }
}
