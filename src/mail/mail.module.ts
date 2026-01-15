import { Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailService } from './services/mail.service';
import { ConfigService } from '@nestjs/config';
import { MailListenerService } from './events/mail-listener.service';

@Module({
  imports: [
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        transport: {
          host: configService.getOrThrow<string>('MAILER_HOST'),
          port: configService.getOrThrow<number>('MAILER_PORT'),
          ignoreTLS: true,
          secure: false,
          pool: true,
        },
        defaults: {
          from: '"No Reply" <noreply@instory.com>',
        },
      }),
    }),
  ],
  providers: [MailService, MailListenerService],
  exports: [MailService],
})
export class MailModule {}
