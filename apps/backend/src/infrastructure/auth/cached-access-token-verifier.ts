import { createHash } from 'node:crypto';

import type { AccessTokenVerifier } from '../../application/port/auth';
import type { Cache } from '../../application/port/cache';

/** キャッシュのキー（JWT そのものではなく、ハッシュを使う）。 */
const cacheKey = (token: string) => `access-token:${createHash('sha256').update(token, 'utf8').digest('hex')}`;

type Cached = { userId: number; expiresAt: number };

/**
 * JWT の検証の結果を、JWT の有効期限までキャッシュする（#23・#26）。
 * - 検証に成功した結果だけを置く（失敗は置かない）
 * - キャッシュが使えないときは、毎回検証する（optionalCache で包んで渡す）
 * - 期限を過ぎた結果は使わない（キャッシュの保持期間の端数で、期限切れの JWT を通さない）
 */
export function cachedAccessTokenVerifier(
  verifier: AccessTokenVerifier,
  cache: Cache,
  now: () => Date = () => new Date(),
): AccessTokenVerifier {
  return {
    async verify(token) {
      const key = cacheKey(token);
      const nowSeconds = Math.floor(now().getTime() / 1000);
      const cached = await cache.get<Cached>(key);
      if (cached && cached.expiresAt > nowSeconds) return cached;

      const result = await verifier.verify(token);
      const ttl = result.expiresAt - nowSeconds;
      if (ttl > 0) await cache.set(key, { userId: result.userId, expiresAt: result.expiresAt }, ttl);
      return result;
    },
  };
}
