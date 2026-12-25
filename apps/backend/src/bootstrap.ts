import { createApp } from './app';
import { MemoryStore } from './infrastructure/cache/memory-store';
import { type Config, loadConfig } from './infrastructure/config';
import { createLogger, serializeError } from './infrastructure/logging/logger';

/**
 * 設定を読み込み、部品を組み立ててアプリを作る（Lambda・ローカルの Node.js の共通の入口）。
 * 回数制限・冪等キーの保持先は、Valkey の実装（#129）ができるまでメモリに持つ。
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
  const store = new MemoryStore();
  const app = createApp({ config, logger, rateLimitStore: store, idempotencyStore: store });
  return { app, config, logger };
}
