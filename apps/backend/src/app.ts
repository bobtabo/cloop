import { Hono } from 'hono';

import type { AccountCleanupQueue } from './application/port/account-cleanup';
import type { AccessTokenIssuer, RefreshTokenGenerator, SocialAuthVerifier } from './application/port/auth';
import type { Cache } from './application/port/cache';
import type { IdempotencyStore } from './application/port/idempotency-store';
import type { ImageSanitizer, ImageStorage, ImageUrlSigner } from './application/port/image-storage';
import type { JobQueue, JobStore } from './application/port/job';
import type { Logger } from './application/port/logger';
import type { RateLimitStore } from './application/port/rate-limit-store';
import type { TransactionRunner } from './application/port/transaction';
import type { WeatherProvider } from './application/port/weather';
import type { SettingsRepository } from './domain/account';
import type { AccountRepository, RefreshTokenRepository } from './domain/auth';
import type { ItemRepository } from './domain/item';
import type { Config } from './infrastructure/config';
import type { AppEnv } from './presentation/http/env';
import { accessLog } from './presentation/middleware/access-log';
import { corsPolicy } from './presentation/middleware/cors';
import { errorHandler, notFoundHandler } from './presentation/middleware/error-handler';
import { requestContext } from './presentation/middleware/request-context';
import type { Authenticator } from './presentation/middleware/authenticate';
import { securityHeaders } from './presentation/middleware/security-headers';
import { accountRoute } from './presentation/route/account';
import { authRoute } from './presentation/route/auth';
import { healthRoute } from './presentation/route/health';
import { itemAnalysesRoute } from './presentation/route/item-analyses';
import { itemsRoute } from './presentation/route/items';
import { jobsRoute } from './presentation/route/jobs';
import { uploadsRoute } from './presentation/route/uploads';
import { weatherRoute } from './presentation/route/weather';

/** アプリが使う部品（起動時に組み立てて渡す。テストでは偽物に差し替える）。 */
export type AppDependencies = {
  config: Pick<Config, 'webOrigins'>;
  logger: Logger;
  rateLimitStore: RateLimitStore;
  idempotencyStore: IdempotencyStore;
  /** 認証（JWT の検証。#26）。 */
  authenticate: Authenticator;
  /** ログイン・リフレッシュ・ログアウト（#25〜#28）。 */
  auth: {
    verifier: SocialAuthVerifier;
    issuer: AccessTokenIssuer;
    tokens: RefreshTokenGenerator;
    accounts: AccountRepository;
    refreshTokens: RefreshTokenRepository;
    transactions: TransactionRunner;
    /** 利用設定（#132）。 */
    settings: SettingsRepository;
    /** 退会の後片付けのキュー（#30）。 */
    cleanupQueue: AccountCleanupQueue;
  };
  imageStorage: ImageStorage;
  /** 画像の EXIF の除去・形式の確認（#24）。 */
  imageSanitizer: ImageSanitizer;
  /** アイテム（#134）。 */
  items: ItemRepository;
  /** 画像を表示するための署名付き URL（#24）。 */
  imageUrlSigner: ImageUrlSigner;
  jobStore: JobStore;
  jobQueue: JobQueue;
  /** 気象の取得（#35）。 */
  weather: WeatherProvider;
  /** ユーザーをまたいで共有するキャッシュ（天気予報。使えなくても続けられるもの）。 */
  sharedCache: Cache;
  /** ID（画像のキー・ジョブ ID）の作り方。 */
  createId: () => string;
  /** 現在の時刻（テストで固定する）。 */
  now?: () => Date;
  /** リクエスト ID の作り方（Lambda を介さないとき）。 */
  createRequestId?: () => string;
};

/**
 * API のアプリを作る（#15・#31）。パスはすべて /api から始める。
 * ミドルウェアの順：リクエスト ID・ログの文脈 → アクセスログ → セキュリティヘッダー → CORS → 各ルート。
 * 各機能のルートは、各実装 Issue でここに足す（認証・回数制限・冪等キー・形式の検証はルートごとに付ける）。
 */
export function createApp(deps: AppDependencies) {
  const app = new Hono<AppEnv>().basePath('/api');

  app.use('*', requestContext(deps.logger, deps.createRequestId));
  app.use('*', accessLog());
  app.use('*', securityHeaders());
  app.use('*', corsPolicy(deps.config.webOrigins));

  app.route('/', healthRoute);
  app.route(
    '/',
    authRoute({
      ...deps.auth,
      authenticate: deps.authenticate,
      webOrigins: deps.config.webOrigins,
      createId: deps.createId,
      now: deps.now ?? (() => new Date()),
    }),
  );
  app.route('/', accountRoute({ ...deps.auth, authenticate: deps.authenticate, now: deps.now ?? (() => new Date()) }));
  app.route(
    '/',
    uploadsRoute({ authenticate: deps.authenticate, storage: deps.imageStorage, createId: deps.createId }),
  );
  app.route(
    '/',
    itemsRoute({
      authenticate: deps.authenticate,
      idempotencyStore: deps.idempotencyStore,
      imageUrlSigner: deps.imageUrlSigner,
      items: deps.items,
      transactions: deps.auth.transactions,
      storage: deps.imageStorage,
      sanitizer: deps.imageSanitizer,
      createId: deps.createId,
      now: deps.now ?? (() => new Date()),
    }),
  );
  app.route(
    '/',
    itemAnalysesRoute({
      authenticate: deps.authenticate,
      rateLimitStore: deps.rateLimitStore,
      store: deps.jobStore,
      queue: deps.jobQueue,
      createId: deps.createId,
      now: deps.now ?? (() => new Date()),
    }),
  );
  app.route(
    '/',
    jobsRoute({ authenticate: deps.authenticate, store: deps.jobStore, imageUrlSigner: deps.imageUrlSigner }),
  );
  app.route(
    '/',
    weatherRoute({
      authenticate: deps.authenticate,
      settings: deps.auth.settings,
      weather: deps.weather,
      cache: deps.sharedCache,
      now: deps.now ?? (() => new Date()),
    }),
  );

  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  return app;
}

export type App = ReturnType<typeof createApp>;
