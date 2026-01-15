import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

export function StorageFileInterceptor(fieldName: string = 'file') {
  return FileInterceptor(fieldName, {
    storage: memoryStorage(),
  });
}
