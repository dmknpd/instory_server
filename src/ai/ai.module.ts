import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AnthropicBedrockMantle } from '@anthropic-ai/bedrock-sdk';
import { AiController } from './ai.controller';
import { AiService } from './services/ai.service';

@Module({
  controllers: [AiController],
  providers: [
    AiService,
    {
      provide: AnthropicBedrockMantle,
      useFactory: (configService: ConfigService) =>
        new AnthropicBedrockMantle({
          awsRegion: configService.getOrThrow<string>('AWS_REGION'),
          awsAccessKey: configService.getOrThrow<string>('AWS_ACCESS_KEY_ID'),
          awsSecretAccessKey: configService.getOrThrow<string>(
            'AWS_SECRET_ACCESS_KEY',
          ),
          defaultHeaders: {
            'anthropic-workspace-id':
              configService.getOrThrow<string>('AI_PROJECT_ID'),
          },
        }),
      inject: [ConfigService],
    },
  ],
})
export class AiModule {}
