import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { dirname, join, relative, sep } from 'path';
import { resizeToWebP } from '../utils/sharp.utils';

@Injectable()
export class SrcSetService {
  private readonly uploadFolderPath: string;
  private readonly widths: number[];
  private readonly quality: number;
  private readonly logger = new Logger(SrcSetService.name);

  constructor(private readonly configService: ConfigService) {
    this.uploadFolderPath = join(
      process.cwd(),
      this.configService.getOrThrow<string>('UPLOAD_FOLDER'),
    );
    this.widths = this.configService
      .getOrThrow<string>('SRCSET_WIDTHS')
      .split(',')
      .map(Number)
      .filter((n) => !isNaN(n) && n > 0);
    this.quality = Number(
      this.configService.getOrThrow<string>('SRCSET_QUALITY'),
    );
  }

  public async generateSrcSet(absoluteFilePath: string): Promise<string> {
    const dir = dirname(absoluteFilePath);
    const entries: string[] = [];

    const results = await Promise.allSettled(
      this.widths.map(async (width) => {
        const outputPath = join(dir, `${width}w.webp`);

        await resizeToWebP(absoluteFilePath, outputPath, width, this.quality);

        entries.push(`${this.toRelativePath(outputPath)} ${width}w`);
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

    return entries.join(', ');
  }

  private toRelativePath(absolutePath: string): string {
    return relative(this.uploadFolderPath, absolutePath).split(sep).join('/');
  }
}
