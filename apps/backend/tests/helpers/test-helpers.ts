/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMiddleware } from 'hono/factory';

import { fakeAdminDeps } from './admin-fakes';
import { type AppDependencies, createApp } from '../../src/app';
import type { Logger } from '../../src/support/logging/logger';
import { MemoryStore } from '../../src/infrastructure/storage/memory/memory-store';
import { createLogger } from '../../src/infrastructure/logging/logger';
import type { AppEnv } from '../../src/presentation/http/env';
import { LoginSession } from '../../src/presentation/http/login-session';
import { setUserId } from '../../src/presentation/middleware/request-context';
import { StubProductSearcher } from '../../src/infrastructure/gateway/stub/stub-product-searcher';
import { JpegSanitizer } from '../../src/infrastructure/image/jpeg-sanitizer';
import { fakeAuthDeps, MemoryCache } from './auth-fakes';
import { memoryItemRepositories } from './item-fakes';
import { MemoryAnnouncementRepository, MemoryAnnouncementRevisionRepository } from './announcement-fakes';
import { MemoryMaintenanceRepository } from './maintenance-fakes';
import { MemoryPolicyVersionRepository } from './policy-fakes';
import {
  fakePublicImageUrls,
  fakeUrlSigner,
  MemoryImageStorage,
  MemoryJobQueue,
  MemoryJobStore,
  FakeWeatherProvider,
} from './fakes';

/**
 * 決まった順の UUID を返す関数を作ります（テスト用）。
 *
 * @returns UUID を返す関数
 */
export function sequentialIds(): () => string {
  let count = 0;
  return () => {
    count += 1;
    return `00000000-0000-4000-8000-${String(count).padStart(12, '0')}`;
  };
}

/**
 * ログの行を集めるロガーを作ります（テスト用）。
 *
 * @returns ロガーと、集めたログの行
 */
export function captureLogger(): { logger: Logger; lines: Record<string, unknown>[] } {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger({
    level: 'debug',
    env: 'test',
    sink: (line) => lines.push(JSON.parse(line) as Record<string, unknown>),
  });
  return { logger, lines };
}

/**
 * テスト用のアプリを作ります。
 * 部品は偽物にし、渡したものだけ差し替えます。
 *
 * @param overrides - 差し替える部品
 * @returns アプリと、偽物の部品
 */
export function testApp(overrides: Partial<AppDependencies> = {}) {
  const { logger, lines } = captureLogger();
  const store = new MemoryStore();
  const deps: AppDependencies = {
    config: { webOrigins: ['https://web.example.test'], adminDebug: false },
    logger,
    rateLimitStore: store,
    idempotencyStore: store,
    authenticate: fakeAuth,
    auth: fakeAuthDeps(),
    admin: fakeAdminDeps(),
    maintenances: new MemoryMaintenanceRepository(),
    announcements: new MemoryAnnouncementRepository(),
    announcementRevisions: new MemoryAnnouncementRevisionRepository(),
    policyVersions: new MemoryPolicyVersionRepository(),
    imageStorage: new MemoryImageStorage(),
    imageSanitizer: new JpegSanitizer(),
    ...memoryItemRepositories(),
    imageUrlSigner: fakeUrlSigner,
    publicImageUrls: fakePublicImageUrls,
    jobStore: new MemoryJobStore(),
    jobQueue: new MemoryJobQueue(),
    productSearchers: [new StubProductSearcher('rakuten'), new StubProductSearcher('yahoo')],
    weather: new FakeWeatherProvider(),
    sharedCache: new MemoryCache(),
    createId: sequentialIds(),
    createRequestId: () => 'req-test',
    ...overrides,
  };
  return { app: createApp(deps), lines, store, deps };
}

/**
 * 認証の代わりに、ヘッダー X-Test-User のユーザー ID を設定する（ログイン状態の認証は auth-route.test.ts で確かめる）。
 * ログイン状態は、JWT が `jwt-{ユーザー ID}`、プロバイダーが Google とする。
 */
export const fakeAuth = createMiddleware<AppEnv>(async (c, next) => {
  const userId = Number(c.req.header('X-Test-User') ?? '1');
  c.set('loginSession', new LoginSession(userId, `jwt-${userId}`, 'google'));
  setUserId(c, userId);
  await next();
});
