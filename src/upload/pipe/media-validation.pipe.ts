import {
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  BadRequestException,
} from '@nestjs/common';

const IMG_EXTENSIONS = ['jpeg', 'png', 'gif'] as const;
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'ogg', 'avi', 'mpeg'] as const;

export const mediaValidationPipe = (
  maxSizeMb: number = 5,
  type: 'avatar' | 'media' = 'media',
  optional: boolean = false,
) => {
  const fileType = rules[type].regEx;
  const allowedExtensions = rules[type].extensions.join(', ');

  return new ParseFilePipe({
    fileIsRequired: !optional,
    validators: [
      new MaxFileSizeValidator({
        maxSize: 1024 * 1024 * maxSizeMb,
        message: `File is too large (max. ${maxSizeMb} MB)`,
      }),
      new FileTypeValidator({
        fileType,
        skipMagicNumbersValidation: true,
        errorMessage: `Unsupported file format. Allowed: ${allowedExtensions}`,
      }),
    ],
    exceptionFactory: (error) => {
      return new BadRequestException({
        message: 'Validation failed',
        errors: {
          [type]: error,
        },
      });
    },
  });
};

const imgExtensionsStr = IMG_EXTENSIONS.join('|');
const imgRegex = new RegExp(`^image/(${imgExtensionsStr})$`);

const videoExtensionsStr = VIDEO_EXTENSIONS.join('|');
const mediaRegex = new RegExp(
  `^(image/(${imgExtensionsStr})|video/(${videoExtensionsStr}))$`,
);

const rules = {
  avatar: {
    extensions: IMG_EXTENSIONS,
    regEx: imgRegex,
  },
  media: {
    extensions: [...IMG_EXTENSIONS, ...VIDEO_EXTENSIONS],
    regEx: mediaRegex,
  },
};
