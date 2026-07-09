import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { S3Service } from './s3.service';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);

  constructor(private readonly s3Service: S3Service) {}

  public async saveAvatar(
    file: Express.Multer.File,
    userId: number,
  ): Promise<{ key: string }> {
    const ext = extname(file.originalname);
    const key = `user-${userId}/avatar/${randomUUID()}${ext}`;

    await this.s3Service.upload(key, file.buffer, file.mimetype);

    return { key };
  }

  public async saveOriginal(
    file: Express.Multer.File,
    userId: number,
  ): Promise<{ key: string; dirName: string }> {
    const dirName = `user-${userId}/media/${randomUUID()}`;
    const ext = extname(file.originalname);
    const key = `${dirName}/original${ext}`;

    await this.s3Service.upload(key, file.buffer, file.mimetype);

    return { key, dirName };
  }

  public async saveThumbnail(
    dirName: string,
    buffer: Buffer,
  ): Promise<{ key: string }> {
    const key = `${dirName}/thumbnail.webp`;

    await this.s3Service.upload(key, buffer, 'image/webp');

    return { key };
  }

  public async saveSrcSet(
    dirName: string,
    variants: Array<{ buffer: Buffer; width: number }>,
  ): Promise<{ srcSet: string; keys: string[] }> {
    const results = await Promise.all(
      variants.map(async (variant) => {
        const key = `${dirName}/${variant.width}w.webp`;

        await this.s3Service.upload(key, variant.buffer, 'image/webp');

        return { key, width: variant.width };
      }),
    );

    return {
      srcSet: JSON.stringify(results),
      keys: results.map((r) => r.key),
    };
  }

  public async deleteFile(filePath: string) {
    await this.s3Service.delete(filePath);
    this.logger.log(`Deleted file from S3: ${filePath}`);
  }

  public async deleteMany(filePaths: string[]) {
    const results = await Promise.allSettled(
      filePaths.map((path) => this.deleteFile(path)),
    );

    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed > 0) {
      this.logger.warn(
        `Failed to delete ${failed} out of ${filePaths.length} file(s) from S3`,
      );
    }
  }

  public async deleteFolder(dirPath: string) {
    await this.s3Service.deleteFolder(dirPath);
    this.logger.log(`Deleted folder from S3: ${dirPath}`);
  }

  public async deleteManyFolders(dirPaths: string[]) {
    const results = await Promise.allSettled(
      dirPaths.map((dirPath) => this.deleteFolder(dirPath)),
    );

    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed > 0) {
      this.logger.warn(
        `Failed to delete ${failed} out of ${dirPaths.length} folder(s) from S3`,
      );
    }
  }
}
