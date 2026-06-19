import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';

@Injectable()
export class SrcSetService {
  private readonly widths: number[];
  private readonly quality: number;
  private readonly logger = new Logger(SrcSetService.name);

  constructor(private readonly configService: ConfigService) {
    this.widths = this.configService
      .getOrThrow<string>('SRCSET_WIDTHS')
      .split(',')
      .map(Number)
      .filter((n) => !isNaN(n) && n > 0);
    this.quality = Number(
      this.configService.getOrThrow<string>('SRCSET_QUALITY'),
    );
  }

  public async generateSrcSet(
    buffer: Buffer,
    dirPrefix: string,
  ): Promise<{
    variants: Array<{ buffer: Buffer; key: string; width: number }>;
  }> {
    const results = await Promise.allSettled(
      this.widths.map(async (width) => {
        const variantBuffer = await sharp(buffer)
          .resize(width, undefined, {
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({ quality: this.quality })
          .toBuffer();

        const key = `${dirPrefix}/${width}w.webp`;

        return { buffer: variantBuffer, key, width };
      }),
    );

    const failures = results.filter((r) => r.status === 'rejected');
    if (failures.length > 0) {
      const errors = failures.map((fail) =>
        fail.reason instanceof Error
          ? fail.reason.message
          : String(fail.reason),
      );
      this.logger.error(
        `SrcSet generation failed for ${failures.length}/${this.widths.length} widths`,
        errors,
      );
      throw new Error('Failed to generate srcset variants');
    }

    const variants = results
      .filter((r) => r.status === 'fulfilled')
      .map((r) => r.value);

    return { variants };
  }
}
