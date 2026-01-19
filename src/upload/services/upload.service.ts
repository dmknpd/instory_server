import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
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

  public saveAvatar(file: Express.Multer.File, userId: number) {
    return this.saveFile(file, userId, 'avatar');
  }

  public saveMedia(file: Express.Multer.File, userId: number) {
    return this.saveFile(file, userId, 'media');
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

  private async saveFile(
    file: Express.Multer.File,
    userId: number,
    folder: string,
  ) {
    const userFolder = `user-${userId}`;

    const uploadPath = join(this.uploadFolderPath, userFolder, folder);

    const uuid = randomUUID();

    const ext = extname(file.originalname);
    const fileName = `${uuid}-${file.originalname}${ext}`;
    const fullPath = join(uploadPath, fileName);

    const path = `${userFolder}/${folder}/${fileName}`;

    try {
      await mkdir(uploadPath, { recursive: true });
      await writeFile(fullPath, file.buffer);

      return path;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to save file for user ${userId}: ${message}`);

      throw new Error('Failed to save file');
    }
  }
}
