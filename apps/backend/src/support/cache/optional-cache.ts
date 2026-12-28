/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Cache } from './cache';
import type { Logger } from '../logging/logger';
import { ExternalServiceError } from '../../errors/external-service-error';
import { serializeError } from '../logging/serialize-error';

/**
 * キャッシュなしで続けられる用途のキャッシュを作ります（#23「キャッシュが使えなくても機能を止めない」）。
 * 使えないときは、読み込みは null（キャッシュなし）、書き込み・削除は何もしません。
 * どちらも warn のログを出します。
 *
 * @param cache - 元のキャッシュ
 * @param logger - ロガー
 * @returns 失敗しないキャッシュ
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
    compareAndReplace: async (key, expected, value, ttlSeconds) => {
      try {
        return await cache.compareAndReplace(key, expected, value, ttlSeconds);
      } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        warn('compareAndReplace', error);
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
