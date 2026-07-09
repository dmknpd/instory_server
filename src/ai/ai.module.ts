import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { AiController } from './ai.controller';
import { AiService } from './services/ai.service';

@Module({
  controllers: [AiController],
  providers: [
    AiService,
    {
      provide: GoogleGenAI,
      useFactory: (configService: ConfigService) =>
        new GoogleGenAI({
          apiKey: configService.getOrThrow<string>('GEMINI_API_KEY'),
        }),
      inject: [ConfigService],
    },
  ],
})
export class AiModule {}
