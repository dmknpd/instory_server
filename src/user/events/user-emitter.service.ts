import { Injectable } from '@nestjs/common';

import { EventEmitter2 } from '@nestjs/event-emitter';

export const AVATAR_UPDATED_EVENT = 'user.avatar.updated';

@Injectable()
export class UserEmitterService {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  public emitAvatarUpdated(oldAvatarPath: string) {
    this.eventEmitter.emit(AVATAR_UPDATED_EVENT, oldAvatarPath);
  }
}
