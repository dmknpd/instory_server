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

    const subject = 'Confirm Your Email Address';
    const content = `
    Hello ${user.username},<br/><br/>
    Thank you for registering. Please confirm your email address by clicking the link below:<br/>
    <a href="${url}">Confirm Email</a><br/><br/>
  `;

    await this.sendMail(user.email, subject, content);
    this.logger.log(`User ${user.id} verification token sended`);
  }

  public async sendPasswordResetEmail(user: User, token: string) {
    const url = `${this.frontendUrl}/reset-password?token=${token}`;

    const subject = 'Reset Your Password';
    const content = `
    Hello ${user.username},<br/><br/>
    You requested a password reset. Please click the link below to set a new password:<br/>
    <a href="${url}">Reset Password</a><br/><br/>
    If you did not request this, please ignore this email.
  `;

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
