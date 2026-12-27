/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Redis, type RedisOptions } from 'ioredis';
import type { Config } from '../../config';

/**
 * Valkey のクライアントを作ります（#23。Redis 互換のため ioredis を使います）。
 *
 * 使えないときに処理を長く止めないよう、接続・コマンドのタイムアウトを短くし、未接続のコマンドは待たずに失敗させます。
 * 接続は最初のコマンドのときに張ります（Lambda のコールドスタートで待ちません）。
 *
 * @param config - Valkey の設定
 * @param overrides - 上書きする ioredis の設定
 * @returns Valkey のクライアント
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
