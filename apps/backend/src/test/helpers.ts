import { createMiddleware } from 'hono/factory';

import { type AppDependencies, createApp } from '../app';
import type { Logger } from '../application/port/logger';
import { MemoryStore } from '../infrastructure/cache/memory-store';
import { createLogger } from '../infrastructure/logging/logger';
import type { AppEnv } from '../presentation/http/env';
import { setUserId } from '../presentation/middleware/request-context';

/** ログの行を集めるロガー（テスト用）。 */
export function captureLogger(): { logger: Logger; lines: Record<string, unknown>[] } {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger({
    level: 'debug',
    env: 'test',
    sink: (line) => lines.push(JSON.parse(line) as Record<string, unknown>),
  });
  return { logger, lines };
}

/** テスト用のアプリ。部品は偽物にし、渡したものだけ差し替える。 */
export function testApp(overrides: Partial<AppDependencies> = {}) {
  const { logger, lines } = captureLogger();
  const store = new MemoryStore();
  const deps: AppDependencies = {
    config: { webOrigins: ['https://web.example.test'] },
    logger,
    rateLimitStore: store,
    idempotencyStore: store,
    createRequestId: () => 'req-test',
    ...overrides,
  };
  return { app: createApp(deps), lines, store, deps };
}

/** 認証の代わりに、ヘッダー X-Test-User のユーザー ID を設定する（認証は #130）。 */
export const fakeAuth = createMiddleware<AppEnv>(async (c, next) => {
  const userId = Number(c.req.header('X-Test-User') ?? '1');
  setUserId(c, userId);
  await next();
});
