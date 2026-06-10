import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { config } from 'dotenv';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';

config();

const configService = new ConfigService();

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.enableCors({
    origin: [configService.getOrThrow<string>('FRONTEND_URL')],
    credentials: true,
  });

  app.use(cookieParser());

  const uploads = configService.getOrThrow<string>('UPLOAD_FOLDER');

  app.useStaticAssets(join(process.cwd(), uploads), {
    prefix: `/${uploads}/`,
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
