import { Injectable } from '@nestjs/common';

import { EventEmitter2 } from '@nestjs/event-emitter';
import { User } from 'src/user/entities/user.entity';

export const MAIL_VERIFICATION_EVENT = 'auth.email_verification_token_created';
export const MAIL_PASSWORD_RESET_EVENT = 'auth.password_reset_token_created';

@Injectable()
export class AuthEmitterService {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  public emitMailVerification(user: User, token: string) {
    this.eventEmitter.emit(MAIL_VERIFICATION_EVENT, { user, token });
  }

  public emitResetPassword(user: User, token: string) {
    this.eventEmitter.emit(MAIL_PASSWORD_RESET_EVENT, { user, token });
  }
}
