import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { dirname, join, relative, sep } from 'path';
import { rename } from 'fs/promises';
import { MediaType } from 'src/story/entities/media.entity';
import { resizeToWebP } from '../utils/sharp.utils';
import ffmpegPath from 'ffmpeg-static';
import ffprobePath from 'ffprobe-static';

const execFileAsync = promisify(execFile);

@Injectable()
export class ThumbnailService {
  private readonly uploadFolderPath: string;
  private readonly width: number;
  private readonly quality: number;
  private readonly ffmpegPath: string;
  private readonly logger = new Logger(ThumbnailService.name);

  constructor(private readonly configService: ConfigService) {
    this.uploadFolderPath = join(
      process.cwd(),
      this.configService.getOrThrow<string>('UPLOAD_FOLDER'),
    );
    this.width = Number(
      this.configService.getOrThrow<string>('THUMBNAIL_WIDTH'),
    );
    this.quality = Number(
      this.configService.getOrThrow<string>('THUMBNAIL_QUALITY'),
    );

    if (!ffmpegPath) {
      throw new Error('FFmpeg binaries not found');
    }

    this.ffmpegPath = ffmpegPath;
  }

  public async generateThumbnail(
    absoluteFilePath: string,
    type: MediaType,
  ): Promise<string> {
    try {
      switch (type) {
        case MediaType.IMAGE:
          return this.generateImageThumbnail(absoluteFilePath);
        case MediaType.VIDEO:
          return this.generateVideoThumbnail(absoluteFilePath);
        default:
          throw new BadRequestException(`Unsupported media type`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to generate thumbnail: ${message}`);
      throw error;
    }
  }

  private async generateImageThumbnail(fullPath: string): Promise<string> {
    const dir = dirname(fullPath);
    const thumbFullPath = join(dir, 'thumbnail.webp');

    await resizeToWebP(fullPath, thumbFullPath, this.width, this.quality);

    return this.toRelativePath(thumbFullPath);
  }

  private async generateVideoThumbnail(fullPath: string): Promise<string> {
    const dir = dirname(fullPath);
    const thumbFullPath = join(dir, 'thumbnail.webp');

    // Extract duration to determine seek position
    let duration = 0;
    try {
      const { stdout: durationOut } = await execFileAsync(ffprobePath, [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        fullPath,
      ]);
      duration = parseFloat(durationOut.trim()) || 0;
    } catch {
      this.logger.warn(
        'ffprobe failed, defaulting to 0s seek for video thumbnail',
      );
    }

    const seekTime = duration >= 5 ? 5 : 0;

    await execFileAsync(this.ffmpegPath, [
      '-ss',
      String(seekTime),
      '-i',
      fullPath,
      '-vframes',
      '1',
      '-q:v',
      '2',
      '-y',
      thumbFullPath,
    ]);

    // Resize the captured frame through sharp
    const tmpPath = thumbFullPath + '.tmp';
    await resizeToWebP(thumbFullPath, tmpPath, this.width, this.quality);

    await rename(tmpPath, thumbFullPath);

    return this.toRelativePath(thumbFullPath);
  }

  private toRelativePath(absolutePath: string): string {
    return relative(this.uploadFolderPath, absolutePath).split(sep).join('/');
  }
}
