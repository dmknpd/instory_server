import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';

@Injectable()
export class UploadService {
  private readonly uploadFolder: string;

  constructor(private readonly configService: ConfigService) {
    this.uploadFolder = this.configService.getOrThrow<string>('UPLOAD_FOLDER');
  }

  public saveAvatar(file: Express.Multer.File, userId: string) {
    return this.saveFile(file, userId, 'avatar');
  }

  public saveMedia(file: Express.Multer.File, userId: string) {
    return this.saveFile(file, userId, 'media');
  }

  private async saveFile(
    file: Express.Multer.File,
    userId: string,
    folder: string,
  ) {
    const userFolder = `user-${userId}`;

    const uploadPath = join(
      process.cwd(),
      this.uploadFolder,
      userFolder,
      folder,
    );

    await mkdir(uploadPath, { recursive: true });

    const uuid = randomUUID();

    const fileName = `${uuid}-${file.originalname}`;
    const fullPath = join(uploadPath, fileName);

    await writeFile(fullPath, file.buffer);

    return `user-${userId}/${folder}/${fileName}`;
  }
}
