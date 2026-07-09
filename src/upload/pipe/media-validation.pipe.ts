import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

import { MEDIA_MAX_SIZE_MB } from '../media.constants';

const IMG_EXTENSIONS = ['jpeg', 'png', 'gif', 'webp'] as const;
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'ogg', 'avi', 'mpeg'] as const;

@Injectable()
export class MediaValidationPipe implements PipeTransform {
  constructor(
    private readonly maxSizeMb = MEDIA_MAX_SIZE_MB,
    private readonly type: MediaType = 'media',
    private readonly optional = false,
    private readonly onlyImages = false,
  ) {}

  transform(files: Express.Multer.File | Express.Multer.File[] | undefined) {
    const errors: Record<string, string> = {};

    const isMultiFile = Array.isArray(files);
    const filesArray = files ? (isMultiFile ? files : [files]) : [];

    if (filesArray.length === 0) {
      if (this.optional) return;

      throw new BadRequestException({
        message: 'Validation failed',
        errors: {
          media: 'File is required',
        },
      });
    }

    const rule = this.onlyImages ? rules.image : rules[this.type];

    filesArray.forEach((file, fileIndex) => {
      // Extract page index from filename prefix (e.g. "__p2__photo.jpg" → page 2).
      const pageIndexMatch = file.originalname.match(/^__p(\d+)__/);
      const pageIndex =
        pageIndexMatch !== null ? parseInt(pageIndexMatch[1], 10) : fileIndex;

      const key = errorKeyMap[this.type](isMultiFile, pageIndex);

      if (file.size > this.maxSizeMb * 1024 * 1024) {
        errors[key] = `File is too large (max. ${this.maxSizeMb} MB)`;
        return;
      }

      if (!rule.regEx.test(file.mimetype)) {
        errors[key] =
          `Unsupported file format. Allowed: ${rule.extensions.join(', ')}`;
      }
    });

    if (Object.keys(errors).length) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors,
      });
    }

    return files;
  }
}

const imgExtensionsStr = IMG_EXTENSIONS.join('|');
const imgRegex = new RegExp(`^image/(${imgExtensionsStr})$`);

const videoExtensionsStr = VIDEO_EXTENSIONS.join('|');
const mediaRegex = new RegExp(
  `^(image/(${imgExtensionsStr})|video/(${videoExtensionsStr}))$`,
);

type MediaType = 'avatar' | 'image' | 'media';

const errorKeyMap: Record<
  MediaType,
  (isMultiFile: boolean, pageIndex: number) => string
> = {
  avatar: () => 'avatar',
  image: () => 'image',
  media: (isMultiFile, pageIndex) =>
    isMultiFile ? `pages.${pageIndex}.media` : 'media',
};

const rules = {
  avatar: {
    extensions: IMG_EXTENSIONS,
    regEx: imgRegex,
  },
  image: {
    extensions: IMG_EXTENSIONS,
    regEx: imgRegex,
  },
  media: {
    extensions: [...IMG_EXTENSIONS, ...VIDEO_EXTENSIONS],
    regEx: mediaRegex,
  },
};
