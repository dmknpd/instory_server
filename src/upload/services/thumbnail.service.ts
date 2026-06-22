import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink, readFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomUUID } from 'crypto';
import sharp from 'sharp';
import { MediaType } from 'src/story/entities/media.entity';
import { resizeToWebP } from '../utils/sharp.utils';
import ffmpegPath from 'ffmpeg-static';
import ffprobePath from 'ffprobe-static';

const execFileAsync = promisify(execFile);

@Injectable()
export class ThumbnailService {
  private readonly width: number;
  private readonly quality: number;
  private readonly ffmpegPath: string;
  private readonly logger = new Logger(ThumbnailService.name);

  constructor(private readonly configService: ConfigService) {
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
    buffer: Buffer,
    originalName: string,
    type: MediaType,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    try {
      switch (type) {
        case MediaType.IMAGE:
          return this.generateImageThumbnail(buffer);
        case MediaType.VIDEO:
          return this.generateVideoThumbnail(buffer);
        default:
          throw new BadRequestException(`Unsupported media type`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to generate thumbnail: ${message}`);
      throw error;
    }
  }

  private async generateImageThumbnail(
    buffer: Buffer,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const thumbBuffer = await sharp(buffer)
      .resize(this.width, undefined, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: this.quality })
      .toBuffer();

    return { buffer: thumbBuffer, mimeType: 'image/webp' };
  }

  private async generateVideoThumbnail(
    buffer: Buffer,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const tmpDir = tmpdir();
    const videoId = randomUUID();
    const videoPath = join(tmpDir, `${videoId}.mp4`);
    const framePath = join(tmpDir, `${videoId}_frame.webp`);
    const resizedPath = join(tmpDir, `${videoId}_thumb.webp`);

    try {
      await writeFile(videoPath, buffer);

      let duration = 0;
      try {
        const { stdout: durationOut } = await execFileAsync(ffprobePath, [
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'default=noprint_wrappers=1:nokey=1',
          videoPath,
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
        videoPath,
        '-vframes',
        '1',
        '-q:v',
        '2',
        '-y',
        framePath,
      ]);

      await resizeToWebP(framePath, resizedPath, this.width, this.quality);

      const thumbBuffer = await readFile(resizedPath);

      return { buffer: thumbBuffer, mimeType: 'image/webp' };
    } finally {
      await unlink(videoPath).catch(() => {});
      await unlink(framePath).catch(() => {});
      await unlink(resizedPath).catch(() => {});
    }
  }
}
