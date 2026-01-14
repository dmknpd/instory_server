import { Injectable } from '@nestjs/common';

import { OnEvent } from '@nestjs/event-emitter';
import {
  MAIL_PASSWORD_RESET_EVENT,
  MAIL_VERIFICATION_EVENT,
} from 'src/user/auth/events/auth-emitter.service';
import { MailService } from '../services/mail.service';
import { User } from 'src/user/entities/user.entity';

@Injectable()
export class MailListenerService {
  constructor(private readonly mailService: MailService) {}

  @OnEvent(MAIL_VERIFICATION_EVENT)
  public async handleSendVerification(payload: { user: User; token: string }) {
    const { user, token } = payload;
    await this.mailService.sendVerificationEmail(user, token);
  }

  @OnEvent(MAIL_PASSWORD_RESET_EVENT)
  public async handleSendPasswordReset(payload: { user: User; token: string }) {
    const { user, token } = payload;
    await this.mailService.sendPasswordResetEmail(user, token);
  }
}
