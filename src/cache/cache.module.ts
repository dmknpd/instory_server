import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { createKeyv } from '@keyv/redis';
import { CACHE_DEFAULT_TTL } from './cache.constants';

@Module({
  imports: [
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: (config: ConfigService) => ({
        stores: [
          createKeyv({
            socket: {
              host: config.getOrThrow('REDIS_HOST'),
              port: config.getOrThrow('REDIS_PORT'),
            },
          }),
        ],
        ttl: CACHE_DEFAULT_TTL,
      }),
      inject: [ConfigService],
    }),
  ],
})
export class RedisCacheModule {}
