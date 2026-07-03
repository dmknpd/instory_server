import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AnthropicBedrockMantle } from '@anthropic-ai/bedrock-sdk';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly modelId: string;
  private readonly maxTokens: number;
  private readonly language: string;

  constructor(
    @Inject(AnthropicBedrockMantle)
    private readonly client: AnthropicBedrockMantle,
    private readonly configService: ConfigService,
  ) {
    this.modelId = this.configService.getOrThrow<string>('AI_MODEL_ID');
    this.maxTokens = Number(
      this.configService.getOrThrow<string>('AI_MAX_TOKENS'),
    );
    this.language = this.configService.getOrThrow<string>(
      'AI_RESPONSE_LANGUAGE',
    );
  }

  public async generateDescription(file: Express.Multer.File): Promise<string> {
    const base64Image = file.buffer.toString('base64');
    const mediaType = file.mimetype as
      | 'image/jpeg'
      | 'image/png'
      | 'image/gif'
      | 'image/webp';

    const prompt = `Describe this image in a single paragraph as a creative, atmospheric story caption in ${this.language}. Focus on mood, setting, and visual details. Keep it under 400 characters.`;

    try {
      const response = await this.client.messages.create({
        model: this.modelId,
        max_tokens: this.maxTokens,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mediaType,
                  data: base64Image,
                },
              },
              {
                type: 'text',
                text: prompt,
              },
            ],
          },
        ],
      });

      const content = response.content[0];
      const text = content.type === 'text' ? content.text?.trim() : undefined;

      if (!text) {
        throw new BadRequestException(
          'Failed to generate description. Please try again.',
        );
      }

      return text.slice(0, 2000);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Bedrock description generation failed: ${errorMessage}`,
      );

      throw new BadRequestException(
        'Failed to generate description. Please try again.',
      );
    }
  }
}
