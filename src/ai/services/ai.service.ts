import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { setTimeout } from 'node:timers/promises';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly modelId: string;
  private readonly maxTokens: number;
  private readonly language: string;

  constructor(
    @Inject(GoogleGenAI)
    private readonly ai: GoogleGenAI,
    private readonly configService: ConfigService,
  ) {
    this.modelId = this.configService.getOrThrow<string>('AI_MODEL_ID');
    this.maxTokens = Number(
      this.configService.getOrThrow<number>('AI_MAX_TOKENS'),
    );
    this.language = this.configService.getOrThrow<string>(
      'AI_RESPONSE_LANGUAGE',
    );
  }

  public async generateDescription(file: Express.Multer.File): Promise<string> {
    const prompt = `Describe this image in a single paragraph as a creative, atmospheric story caption in ${this.language}. Focus on mood, setting, and visual details. Keep it under 400 characters.`;

    return this.generateContent(file, prompt, 'description');
  }

  public async generateTitle(file: Express.Multer.File): Promise<string> {
    const prompt = `Generate a short, catchy title for this image in ${this.language}. The title should be evocative and fit a story or post. Keep it under 50 characters. Return only the title, no extra text.`;

    return this.generateContent(file, prompt, 'title');
  }

  private readonly maxGenerationRetries = 3;
  private readonly retryBaseDelayMs = 1000;

  private async generateContent(
    file: Express.Multer.File,
    prompt: string,
    label: string,
  ): Promise<string> {
    const base64Image = file.buffer.toString('base64');
    const mediaType = file.mimetype;

    this.logger.log(
      `Gemini ${label} generation started | model=${this.modelId} | mime=${mediaType} | size=${(file.size / 1024).toFixed(1)}KB`,
    );

    let lastError: unknown;

    for (let attempt = 1; attempt <= this.maxGenerationRetries; attempt++) {
      try {
        const response = await this.ai.models.generateContent({
          model: this.modelId,
          contents: [
            prompt,
            {
              inlineData: {
                data: base64Image,
                mimeType: mediaType,
              },
            },
          ],
          config: {
            maxOutputTokens: this.maxTokens,
          },
        });

        const text = response.text?.trim();

        if (!text) {
          throw new BadRequestException(
            `Failed to generate ${label}. Please try again.`,
          );
        }

        this.logger.log(
          `Gemini ${label} generation succeeded on attempt ${attempt}/${this.maxGenerationRetries} | textLength=${text.length}`,
        );

        return text;
      } catch (error) {
        lastError = error;

        if (attempt < this.maxGenerationRetries) {
          const delay = this.retryBaseDelayMs * Math.pow(2, attempt - 1);
          this.logger.warn(
            `Gemini ${label} generation attempt ${attempt}/${this.maxGenerationRetries} failed, retrying in ${delay}ms`,
          );
          await setTimeout(delay);
        }
      }
    }

    // All retries exhausted — log and throw
    if (lastError instanceof BadRequestException) {
      throw lastError;
    }

    const message =
      lastError instanceof Error ? lastError.message : String(lastError);
    this.logger.error(
      `Gemini ${label} generation failed after ${this.maxGenerationRetries} attempts: ${message}`,
    );

    throw new BadRequestException(
      `Failed to generate ${label}. Please try again.`,
    );
  }
}
