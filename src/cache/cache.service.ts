import { Inject, Injectable, Logger } from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { Keyv } from 'keyv';
import KeyvRedis, { RedisClientConnectionType } from '@keyv/redis';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(@Inject(CACHE_MANAGER) private readonly cacheManager: Cache) {}

  async get<T>(key: string): Promise<T | undefined> {
    try {
      return await this.cacheManager.get<T>(key);
    } catch (error) {
      this.logger.error(`Cache get failed for key "${key}"`, error);
    }
  }

  async set(key: string, value: unknown, ttl?: number): Promise<void> {
    try {
      await this.cacheManager.set(key, value, ttl);
    } catch (error) {
      this.logger.error(`Cache set failed for key "${key}"`, error);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.cacheManager.del(key);
    } catch (error) {
      this.logger.error(`Cache del failed for key "${key}"`, error);
    }
  }

  async wrap<T>(
    key: string,
    factory: () => Promise<T>,
    ttl?: number,
  ): Promise<{ data: T; fromCache: boolean }> {
    const cached = await this.get<T>(key);

    if (cached !== undefined) {
      return { data: cached, fromCache: true };
    }

    const data = await factory();

    await this.set(key, data, ttl);

    return { data, fromCache: false };
  }

  async delByPattern(pattern: string): Promise<void> {
    try {
      const client = this.getRedisClient();

      if (!client) {
        this.logger.warn('delByPattern: Redis client not available, skipping');
        return;
      }

      let cursor = '0';
      const keysToDelete: string[] = [];

      do {
        const result = await client.scan(cursor, {
          MATCH: pattern,
          COUNT: 100,
        });

        cursor = result.cursor;
        if (result.keys.length > 0) {
          keysToDelete.push(...result.keys);
        }
      } while (cursor !== '0');

      if (keysToDelete.length > 0) {
        await client.del(keysToDelete);
        this.logger.debug(
          `delByPattern "${pattern}": deleted ${keysToDelete.length} keys`,
        );
      }
    } catch (error) {
      this.logger.error(`delByPattern failed for pattern "${pattern}"`, error);
    }
  }

  private getRedisClient(): RedisClientConnectionType | null {
    try {
      const stores: Keyv[] = this.cacheManager.stores;
      const keyv = stores[0];
      if (!keyv) return null;

      const store: unknown = keyv.store;

      if (store instanceof KeyvRedis) {
        return store.client;
      }

      return null;
    } catch {
      return null;
    }
  }
}
