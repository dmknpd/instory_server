import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { MediaRepository } from '../repositories/media.repository';
import { Media, MediaType } from '../entities/media.entity';
import { MediaEmitterService } from '../events/media-emitter.service';
import { UploadService } from 'src/upload/services/upload.service';
import { ThumbnailService } from 'src/upload/services/thumbnail.service';
import { SrcSetService } from 'src/upload/services/srcset.service';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MediaService {
  private readonly uploadFolderPath: string;
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly repository: MediaRepository,
    private readonly mediaEmitter: MediaEmitterService,
    private readonly uploadService: UploadService,
    private readonly thumbnailService: ThumbnailService,
    private readonly srcSetService: SrcSetService,
    private readonly configService: ConfigService,
  ) {
    this.uploadFolderPath = join(
      process.cwd(),
      this.configService.getOrThrow<string>('UPLOAD_FOLDER'),
    );
  }

  public async createMediaWithFile(
    manager: EntityManager,
    file: Express.Multer.File,
    userId: number,
  ): Promise<{ media: Media; dirName: string }> {
    const type = this.getMediaType(file);
    let uploadedDirName: string | undefined;

    try {
      const { filePath, dirName } = await this.uploadService.saveMedia(
        file,
        userId,
      );
      uploadedDirName = dirName;

      const fullPath = join(this.uploadFolderPath, filePath);

      const thumbnail = await this.thumbnailService.generateThumbnail(
        fullPath,
        type,
      );

      let srcSet: string | undefined;
      if (type === MediaType.IMAGE) {
        srcSet = await this.srcSetService.generateSrcSet(fullPath);
      }

      const media = await this.repository.createMediaWithManager(
        manager,
        filePath,
        type,
        thumbnail,
        srcSet,
      );

      return { media, dirName };
    } catch (error) {
      if (uploadedDirName) {
        await this.uploadService
          .deleteFolder(uploadedDirName)
          .catch((cleanupErr) => {
            const msg =
              cleanupErr instanceof Error
                ? cleanupErr.message
                : String(cleanupErr);
            this.logger.warn(`Cleanup failed for ${uploadedDirName}: ${msg}`);
          });
      }
      throw error;
    }
  }

  public async createMediaWithManager(
    manager: EntityManager,
    path: string,
    type: MediaType,
    thumbnail: string,
  ) {
    return this.repository.createMediaWithManager(
      manager,
      path,
      type,
      thumbnail,
    );
  }

  public async getByIdOrThrow(id: number, relations?: string[]) {
    const media = await this.repository.findOneById(id, relations);

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }

  public async deleteById(id: number) {
    const media = await this.getByIdOrThrow(id);

    // Extract dirName from path: "user-5/media/uuid/original.jpg" -> "user-5/media/uuid"
    const dirName = media.path.substring(0, media.path.lastIndexOf('/'));

    await this.repository.deleteById(id);

    this.mediaEmitter.emitMediaDeleteFolders([dirName]);
  }

  public async deleteMediaWithManager(manager: EntityManager, id: number) {
    await this.repository.deleteMediaWithManager(manager, id);
  }

  // --- Utils ---
  public getMediaType(file: Express.Multer.File): MediaType {
    if (file.mimetype.startsWith('image/')) return MediaType.IMAGE;

    if (file.mimetype.startsWith('video/')) return MediaType.VIDEO;

    throw new BadRequestException(`Unsupported media type: ${file.mimetype}`);
  }
}
