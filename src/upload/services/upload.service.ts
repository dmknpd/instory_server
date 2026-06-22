import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { S3Service } from './s3.service';
import { ThumbnailService } from './thumbnail.service';
import { SrcSetService } from './srcset.service';
import { MediaType } from 'src/story/entities/media.entity';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);

  constructor(
    private readonly s3Service: S3Service,
    private readonly thumbnailService: ThumbnailService,
    private readonly srcSetService: SrcSetService,
  ) {}

  public async saveAvatar(
    file: Express.Multer.File,
    userId: number,
  ): Promise<{ key: string }> {
    const ext = extname(file.originalname);
    const key = `user-${userId}/avatar/${randomUUID()}${ext}`;

    await this.s3Service.upload(key, file.buffer, file.mimetype);

    return { key };
  }

  public async saveMedia(
    file: Express.Multer.File,
    userId: number,
    type: MediaType,
  ): Promise<{
    originalKey: string;
    thumbnailKey: string;
    srcSet?: string;
    dirName: string;
  }> {
    const dirName = `user-${userId}/media/${randomUUID()}`;
    const ext = extname(file.originalname);
    const originalKey = `${dirName}/original${ext}`;
    const thumbnailKey = `${dirName}/thumbnail.webp`;

    try {
      const { buffer: thumbBuffer } =
        await this.thumbnailService.generateThumbnail(
          file.buffer,
          file.originalname,
          type,
        );

      let srcSet: string | undefined;
      const uploadPromises: Promise<void>[] = [
        this.s3Service.upload(originalKey, file.buffer, file.mimetype),
        this.s3Service.upload(thumbnailKey, thumbBuffer, 'image/webp'),
      ];

      if (type === MediaType.IMAGE) {
        const { variants } = await this.srcSetService.generateSrcSet(
          file.buffer,
          dirName,
        );

        srcSet = JSON.stringify(
          variants.map((variant) => ({
            key: variant.key,
            width: variant.width,
          })),
        );

        for (const variant of variants) {
          uploadPromises.push(
            this.s3Service.upload(variant.key, variant.buffer, 'image/webp'),
          );
        }
      }

      await Promise.all(uploadPromises);

      return { originalKey, thumbnailKey, srcSet, dirName };
    } catch (error) {
      await this.s3Service.deleteFolder(dirName).catch((cleanupErr) => {
        const msg =
          cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
        this.logger.warn(`Cleanup failed for ${dirName}: ${msg}`);
      });

      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to save media for user ${userId}: ${message}`);
      throw new Error('Failed to save media');
    }
  }

  public async deleteFile(filePath: string) {
    await this.s3Service.delete(filePath);
  }

  public async deleteMany(filePaths: string[]) {
    await Promise.allSettled(filePaths.map((path) => this.deleteFile(path)));
  }

  public async deleteFolder(dirPath: string) {
    await this.s3Service.deleteFolder(dirPath);
  }

  public async deleteManyFolders(dirPaths: string[]) {
    await Promise.allSettled(
      dirPaths.map((dirPath) => this.deleteFolder(dirPath)),
    );
  }
}
