import { Redis, type RedisOptions } from 'ioredis';
import type { Config } from '../config';

/**
 * Valkey のクライアントを作る（#23。Redis 互換のため ioredis を使う）。
 * 使えないときに処理を長く止めないよう、接続・コマンドのタイムアウトを短くし、未接続のコマンドは待たずに失敗させる。
 * 接続は最初のコマンドのときに張る（Lambda のコールドスタートで待たない）。
 */
export function createValkeyClient(config: Config['valkey'], overrides: RedisOptions = {}): Redis {
  return new Redis({
    host: config.host,
    port: config.port,
    db: config.db,
    lazyConnect: true,
    connectTimeout: 1000,
    commandTimeout: 1000,
    maxRetriesPerRequest: 1,
    // 切れたときの再接続は、間隔を空けて続ける（最大 2 秒）
    retryStrategy: (times) => Math.min(times * 200, 2000),
    ...overrides,
  });
}
