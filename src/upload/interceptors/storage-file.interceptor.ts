import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

export function StorageFileInterceptor(fieldName: string = 'file') {
  return FileInterceptor(fieldName, {
    storage: memoryStorage(),
  });
}

export function StorageFilesInterceptor(
  fieldName: string = 'file',
  maxCount: number = 7,
) {
  return FilesInterceptor(fieldName, maxCount, {
    storage: memoryStorage(),
  });
}
