import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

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
    const prompt = `Generate a short, catchy title for this image in ${this.language}. The title should be evocative and fit a story or post. Keep it under 100 characters. Return only the title, no extra text.`;

    return this.generateContent(file, prompt, 'title');
  }

  private async generateContent(
    file: Express.Multer.File,
    prompt: string,
    label: string,
  ): Promise<string> {
    const base64Image = file.buffer.toString('base64');
    const mediaType = file.mimetype;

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

      return text.slice(0, 2000);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Gemini ${label} generation failed: ${message}`);

      throw new BadRequestException(
        `Failed to generate ${label}. Please try again.`,
      );
    }
  }
}
