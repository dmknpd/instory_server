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
  ): Promise<{ originalKey: string; dirName: string }> {
    const dirName = `user-${userId}/media/${randomUUID()}`;
    const ext = extname(file.originalname);
    const originalKey = `${dirName}/original${ext}`;

    await this.s3Service.upload(originalKey, file.buffer, file.mimetype);

    return { originalKey, dirName };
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
