import { Injectable } from '@nestjs/common';

import { EventEmitter2 } from '@nestjs/event-emitter';

export const MEDIA_DELETE_FILES = 'media.delete-files';

@Injectable()
export class MediaEmitterService {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  public emitMediaDeleteFiles(paths: string[]) {
    this.eventEmitter.emit(MEDIA_DELETE_FILES, paths);
  }
}
