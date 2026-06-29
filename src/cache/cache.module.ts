import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { createKeyv } from '@keyv/redis';
import { CACHE_DEFAULT_TTL } from './cache.constants';
import { CacheService } from './cache.service';

@Module({
  imports: [
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: (config: ConfigService) => ({
        stores: [
          createKeyv({
            socket: {
              host: config.getOrThrow('REDIS_HOST'),
              port: Number(config.getOrThrow('REDIS_PORT')),
              ...(config.get<string>('REDIS_TLS') === 'true' && { tls: true }),
            },
          }),
        ],
        ttl: CACHE_DEFAULT_TTL,
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [CacheService],
  exports: [CacheService],
})
export class RedisCacheModule {}
