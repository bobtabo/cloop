import { createApp } from './app';
import { createValkeyClient, ValkeyIdempotencyStore, ValkeyRateLimitStore } from './infrastructure/cache/valkey';
import { type Config, loadConfig } from './infrastructure/config';
import { createLogger, serializeError } from './infrastructure/logging/logger';
import { createDatabase, DrizzleTransactionRunner } from './infrastructure/persistence/database';

/** Valkey の接続のエラーを、ログに出しすぎないための間隔（ミリ秒）。 */
const VALKEY_ERROR_LOG_INTERVAL_MS = 30_000;

/**
 * 設定を読み込み、部品を組み立ててアプリを作る（Lambda・ローカルの Node.js の共通の入口）。
 * DB・Valkey は、最初に使うときに接続する（ヘルスチェックや、使わない API では接続しない）。
 */
export async function bootstrap() {
  let config: Config;
  try {
    config = await loadConfig();
  } catch (error) {
    // 設定の誤りは、設定を読む前でもログに出す（JSON 1 行）
    createLogger({ level: 'error', env: process.env.APP_ENV ?? 'unknown' }).error('config_error', {
      error: serializeError(error),
    });
    throw error;
  }
  const logger = createLogger({ level: config.logLevel, env: config.appEnv });

  const valkey = createValkeyClient(config.valkey);
  let lastValkeyErrorAt = 0;
  valkey.on('error', (error: unknown) => {
    // 使えない間は、キャッシュなしで動く（#23）。ログは間隔を空けて出す
    const now = Date.now();
    if (now - lastValkeyErrorAt < VALKEY_ERROR_LOG_INTERVAL_MS) return;
    lastValkeyErrorAt = now;
    logger.warn('valkey_error', { error: serializeError(error) });
  });

  const database = createDatabase(config.db);
  const transactions = new DrizzleTransactionRunner(database.db);

  const app = createApp({
    config,
    logger,
    rateLimitStore: new ValkeyRateLimitStore(valkey),
    idempotencyStore: new ValkeyIdempotencyStore(valkey),
  });
  return { app, config, logger, database, transactions, valkey };
}
