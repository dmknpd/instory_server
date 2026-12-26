import { Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailService } from './services/mail.service';
import { ConfigService } from '@nestjs/config';
import { MailProcessor } from './processors/mail.processor';

@Module({
  imports: [
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        transport: {
          host: configService.getOrThrow<string>('MAILER_HOST'),
          port: configService.getOrThrow<number>('MAILER_PORT'),
          secure: false,
          pool: true,
          auth: {
            user: configService.getOrThrow<string>('MAILER_USER'),
            pass: configService.getOrThrow<string>('MAILER_PASSWORD'),
          },
        },
        defaults: {
          from: '"No Reply" <noreply@instory.com>',
        },
      }),
    }),
  ],
  providers: [MailService, MailProcessor],
  exports: [MailService],
})
export class MailModule {}
