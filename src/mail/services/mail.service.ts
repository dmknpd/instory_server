import { MailerService } from '@nestjs-modules/mailer';
import { Injectable, Logger } from '@nestjs/common';
import { User } from 'src/user/entities/user.entity';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {
  private readonly frontendUrl: string;
  private readonly logger = new Logger(MailService.name);

  constructor(
    private mailerService: MailerService,
    private configService: ConfigService,
  ) {
    this.frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
  }

  public async sendVerificationEmail(user: User, token: string) {
    const url = `${this.frontendUrl}/confirm?token=${token}`;

    const subject = 'Confirm Registration';
    const content = `Please confirm your email address by clicking <a href="${url}">this link</a>.`;

    await this.sendMail(user.email, subject, content);
    this.logger.log(`User ${user.id} verification token sended`);
  }

  private async sendMail(email: string, subject: string, content: string) {
    await this.mailerService.sendMail({
      to: email,
      subject,
      html: content,
    });
  }
}
