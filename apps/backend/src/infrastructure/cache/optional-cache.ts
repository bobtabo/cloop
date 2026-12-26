import type { Cache } from '../../support/cache/cache';
import type { Logger } from '../../support/logging/logger';
import { ExternalServiceError } from '../../domain/error';
import { serializeError } from '../logging/logger';

/**
 * キャッシュなしで続けられる用途のキャッシュ（#23「キャッシュが使えなくても機能を止めない」）。
 * 使えないときは、読み込みは null（キャッシュなし）、書き込み・削除は何もしない。どちらも warn のログを出す。
 */
export function optionalCache(cache: Cache, logger: Logger): Cache {
  const warn = (operation: string, error: unknown) =>
    logger.warn('cache_unavailable', { operation, error: serializeError(error) });
  return {
    get: async <T>(key: string) => {
      try {
        return await cache.get<T>(key);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('get', error);
        return null;
      }
    },
    set: async (key, value, ttlSeconds) => {
      try {
        await cache.set(key, value, ttlSeconds);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('set', error);
      }
    },
    replace: async (key, value, ttlSeconds) => {
      try {
        return await cache.replace(key, value, ttlSeconds);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('replace', error);
        return false;
      }
    },
    delete: async (...keys) => {
      try {
        await cache.delete(...keys);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('delete', error);
      }
    },
  };
}
