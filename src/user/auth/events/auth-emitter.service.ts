import { Injectable } from '@nestjs/common';

import { EventEmitter2 } from '@nestjs/event-emitter';
import { User } from 'src/user/entities/user.entity';

export const MAIL_VERIFICATION_EVENT = 'mail.send.verification';

@Injectable()
export class AuthEmitterService {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  public emitMailVerification(user: User, token: string) {
    this.eventEmitter.emit(MAIL_VERIFICATION_EVENT, { user, token });
  }
}
