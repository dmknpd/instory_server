import {
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';

const avatar = /^image\/(png|jpeg|webp)$/;
const media = /^(image\/(png|jpeg|webp)|video\/(mp4|webm))$/;

export const mediaValidationPipe = (
  maxSizeMb: number = 5,
  type: 'avatar' | 'media' = 'media',
) => {
  const fileType = type === 'avatar' ? avatar : media;

  return new ParseFilePipe({
    validators: [
      new MaxFileSizeValidator({
        maxSize: 1024 * 1024 * maxSizeMb,
        message: `File is too large (max. ${maxSizeMb} MB)`,
      }),
      new FileTypeValidator({
        fileType,
      }),
    ],
  });
};
