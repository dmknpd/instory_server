import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, rm, unlink, writeFile } from 'fs/promises';
import { extname, join } from 'path';

@Injectable()
export class UploadService {
  private readonly uploadFolderPath: string;
  private readonly logger = new Logger(UploadService.name);

  constructor(private readonly configService: ConfigService) {
    this.uploadFolderPath = join(
      process.cwd(),
      this.configService.getOrThrow<string>('UPLOAD_FOLDER'),
    );
  }

  public async saveAvatar(
    file: Express.Multer.File,
    userId: number,
  ): Promise<string> {
    const relativeDir = `user-${userId}/avatar`;
    const ext = extname(file.originalname);
    const fileName = `${randomUUID()}${ext}`;

    await this.persistFile(file.buffer, relativeDir, fileName, userId);
    return `${relativeDir}/${fileName}`;
  }

  public async saveMedia(
    file: Express.Multer.File,
    userId: number,
  ): Promise<{ filePath: string; dirName: string }> {
    const dirName = `user-${userId}/media/${randomUUID()}`;
    const ext = extname(file.originalname);
    const fileName = `original${ext}`;

    await this.persistFile(file.buffer, dirName, fileName, userId);
    return { filePath: `${dirName}/${fileName}`, dirName };
  }

  public async deleteFile(filePath: string) {
    try {
      const fullPath = join(this.uploadFolderPath, filePath);
      await unlink(fullPath);
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        this.logger.warn(`File not found: ${filePath}`);
        return;
      }

      const message = error instanceof Error ? error.message : String(error);

      this.logger.error(
        `File not found or can't delete: ${filePath}. Reason: ${message}`,
      );

      throw new Error('Failed to delete file');
    }
  }

  public async deleteMany(filePaths: string[]) {
    await Promise.allSettled(filePaths.map((path) => this.deleteFile(path)));
  }

  public async deleteFolder(dirPath: string) {
    try {
      const fullPath = join(this.uploadFolderPath, dirPath);
      await rm(fullPath, { recursive: true, force: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to delete folder: ${dirPath}. Reason: ${message}`,
      );
      throw new Error('Failed to delete folder');
    }
  }

  public async deleteManyFolders(dirPaths: string[]) {
    await Promise.allSettled(
      dirPaths.map((dirPath) => this.deleteFolder(dirPath)),
    );
  }

  private async persistFile(
    buffer: Buffer,
    relativeDir: string,
    fileName: string,
    userId: number,
  ): Promise<void> {
    const uploadDir = join(this.uploadFolderPath, relativeDir);
    const fullPath = join(uploadDir, fileName);
    try {
      await mkdir(uploadDir, { recursive: true });
      await writeFile(fullPath, buffer);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to save file for user ${userId}: ${message}`);
      throw new Error('Failed to save file');
    }
  }
}
