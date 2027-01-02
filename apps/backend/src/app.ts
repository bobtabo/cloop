/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';
import { every } from 'hono/combine';

import type { ProductSearcher } from './domain/product/gateway/product-searcher';
import type { WeatherProvider } from './domain/weather/gateway/weather-provider';

import type { AdminAuthVerifier } from './domain/admin/gateway/admin-auth-verifier';
import type { StaffOperationRepository } from './domain/admin/repository/staff-operation-repository';
import type { AnnouncementRepository } from './domain/announcement/repository/announcement-repository';
import type { AnnouncementRevisionRepository } from './domain/announcement/repository/announcement-revision-repository';
import type { MaintenanceRepository } from './domain/maintenance/repository/maintenance-repository';
import type { PolicyVersionRepository } from './domain/policy/repository/policy-version-repository';
import type { UserOperationRepository } from './domain/user/repository/user-operation-repository';
import type { StaffRepository } from './domain/admin/repository/staff-repository';
import type { ChatRequestVerifier } from './domain/notification/gateway/chat-request-verifier';
import type { AuthorizationServer } from './domain/user/gateway/authorization-server';
import type { SocialAuthVerifier } from './domain/user/gateway/social-auth-verifier';
import type { Cache } from './support/cache/cache';
import type { UserCacheCleaner } from './support/cache/user-cache-cleaner';
import type { IdempotencyStore } from './support/cache/idempotency-store';
import type { ImageSanitizer } from './domain/image/gateway/image-sanitizer';
import type { ImageStorage } from './domain/image/gateway/image-storage';
import type { ImageUrlSigner } from './domain/image/gateway/image-url-signer';
import type { PublicImageUrlBuilder } from './domain/image/gateway/public-image-url-builder';
import type { JobQueue } from './domain/job/gateway/job-queue';
import type { JobStore } from './domain/job/gateway/job-store';
import type { Logger } from './support/logging/logger';
import type { RateLimitStore } from './support/cache/rate-limit-store';
import type { TransactionRunner } from './support/database/transaction-runner';
import type { ItemImageRepository } from './domain/item/repository/item-image-repository';
import type { ItemProductRepository } from './domain/item/repository/item-product-repository';
import type { ItemRepository } from './domain/item/repository/item-repository';
import type { UserProviderRepository } from './domain/user/repository/user-provider-repository';
import type { UserRepository } from './domain/user/repository/user-repository';
import type { UserSettingRepository } from './domain/user/repository/user-setting-repository';
import type { WearRecordItemRepository } from './domain/wear-record/repository/wear-record-item-repository';
import type { WearRecordRepository } from './domain/wear-record/repository/wear-record-repository';
import type { Config } from './infrastructure/config';
import type { AppEnv } from './presentation/http/env';
import { AdminSessionStore } from './presentation/http/admin-session-store';
import { LoginSessionStore } from './presentation/http/login-session-store';
import { accessLog } from './presentation/middleware/access-log';
import { maintenanceGuard } from './presentation/middleware/maintenance-guard';
import { activeUserGuard } from './presentation/middleware/active-user';
import { adminAuthenticator } from './presentation/middleware/admin-authenticate';
import { corsPolicy } from './presentation/middleware/cors';
import { errorHandler, notFoundHandler } from './presentation/middleware/error-handler';
import { requestContext } from './presentation/middleware/request-context';
import { type Authenticator, sessionAuthenticator } from './presentation/middleware/authenticate';
import { securityHeaders } from './presentation/middleware/security-headers';
import { announcementRoute } from './presentation/route/announcement-route';
import { contentImageRoute } from './presentation/route/content-image-route';
import { maintenanceRoute } from './presentation/route/maintenance-route';
import { policyRoute } from './presentation/route/policy-route';
import { publishedContentRoute } from './presentation/route/published-content-route';
import { adminUserRoute } from './presentation/route/admin-user-route';
import { adminAuthRoute } from './presentation/route/admin-auth-route';
import { debugRoute } from './presentation/route/debug-route';
import { staffRoute } from './presentation/route/staff-route';
import { slackInteractionRoute } from './presentation/route/slack-interaction-route';
import { authRoute } from './presentation/route/auth-route';
import { healthRoute } from './presentation/route/health-route';
import { itemRoute } from './presentation/route/item-route';
import { jobRoute } from './presentation/route/job-route';
import { providerRoute } from './presentation/route/provider-route';
import { settingRoute } from './presentation/route/setting-route';
import { uploadRoute } from './presentation/route/upload-route';
import { productRoute } from './presentation/route/product-route';
import { suggestionRoute } from './presentation/route/suggestion-route';
import { weatherRoute } from './presentation/route/weather-route';
import { wearRecordRoute } from './presentation/route/wear-record-route';

/** アプリが使う部品（起動時に組み立てて渡す、テストでは偽物に差し替える）。 */
export type AppDependencies = {
  config: Pick<Config, 'webOrigins' | 'adminDebug'>;
  logger: Logger;
  rateLimitStore: RateLimitStore;
  idempotencyStore: IdempotencyStore;
  /**
   * 認証の差し替え（テスト用）。
   * 省略するとログイン状態の認証にする。
   */
  authenticate?: Authenticator;
  /** 認証・利用設定・プロバイダーの連携・退会。 */
  auth: {
    /** ソーシャルログイン（Google・LINE・Amazon）の認証結果の検証。 */
    verifier: SocialAuthVerifier;
    /** 認可サーバー（ログインのときに JWT を発行・検証する）。 */
    authorizationServer: AuthorizationServer;
    users: UserRepository;
    userProviders: UserProviderRepository;
    userSettings: UserSettingRepository;
    transactions: TransactionRunner;
    /** ログイン状態の置き場所（キャッシュ）。 */
    sessionCache: Cache & UserCacheCleaner;
    /** 退会の後片付けのキュー。 */
    jobQueue: Pick<JobQueue, 'sendAccountCleanup'>;
  };
  /** 管理サイトの認証・利用承認（ログイン状態の置き場所・トランザクションは auth と同じものを使う、#230）。 */
  admin: {
    /** 管理サイトの Google のログインの検証。 */
    verifier: AdminAuthVerifier;
    accounts: StaffRepository;
    operations: StaffOperationRepository;
    /** 管理サイトからの利用者への操作の記録（利用停止・停止解除・強制ログアウト）。 */
    userOperations: UserOperationRepository;
    /** Slack の署名の確認（Slack App の設定が無ければ null）。 */
    chatVerifier: ChatRequestVerifier | null;
    /** 利用申請の通知・Slack の操作のキュー。 */
    jobQueue: Pick<JobQueue, 'sendApprovalRequest' | 'sendApprovalInteraction' | 'sendApprovalMessageUpdate'>;
  };
  /** メンテナンス（予約・履歴、利用者の API を止めるかの確認にも使う）。 */
  maintenances: MaintenanceRepository;
  /** お知らせと、その改定履歴。 */
  announcements: AnnouncementRepository;
  announcementRevisions: AnnouncementRevisionRepository;
  /** 利用規約・プライバシーポリシーの版。 */
  policyVersions: PolicyVersionRepository;
  imageStorage: ImageStorage;
  /** 画像の EXIF の除去・形式の確認（#24）。 */
  imageSanitizer: ImageSanitizer;
  /** アイテム（items・item_images・item_products、#134）。 */
  items: ItemRepository;
  itemImages: ItemImageRepository;
  itemProducts: ItemProductRepository;
  /** 着用履歴のアイテム（着用の集計・画像の参照）。 */
  /** 着用履歴（コーディネート提案で AI に渡す）。 */
  wearRecords: WearRecordRepository;
  wearRecordItems: WearRecordItemRepository;
  /** 画像を表示するための署名付き URL（#24）。 */
  imageUrlSigner: ImageUrlSigner;
  /** 公開中のコンテンツの画像の URL（署名なし、ローカルは署名付きで代わりにする）。 */
  publicImageUrls: PublicImageUrlBuilder;
  jobStore: JobStore;
  jobQueue: JobQueue;
  /** 商品検索（検索する順、楽天市場 → Yahoo!ショッピング、#35）。 */
  productSearchers: readonly ProductSearcher[];
  /** 気象の取得（#35）。 */
  weather: WeatherProvider;
  /** ユーザーをまたいで共有するキャッシュ（天気予報、使えなくても続けられるもの）。 */
  sharedCache: Cache;
  /** ID（画像のキー・ジョブ ID）の作り方。 */
  createId: () => string;
  /** 現在の時刻（テストで固定する）。 */
  now?: () => Date;
  /** リクエスト ID の作り方（Lambda を介さないとき）。 */
  createRequestId?: () => string;
};

/**
 * `/api` から始まる、空の Hono のアプリを作ります。
 *
 * @returns Hono のアプリ
 */
const createBaseApp = () => new Hono<AppEnv>().basePath('/api');

/** API のアプリ（ルートを付ける前） */
type ApiApp = ReturnType<typeof createBaseApp>;

/** ルートで共通に使う部品 */
type RouteContext = { authenticate: Authenticator; now: () => Date };

/**
 * クローゼット（画像のアップロード・アイテム・商品情報）のルートを付けます。
 *
 * @param app - API のアプリ
 * @param deps - アプリが使う部品
 * @param context - ルートで共通に使う部品
 */
const mountClosetRoutes = (app: ApiApp, deps: AppDependencies, { authenticate, now }: RouteContext): void => {
  const closet = {
    authenticate,
    imageUrlSigner: deps.imageUrlSigner,
    items: deps.items,
    itemImages: deps.itemImages,
    itemProducts: deps.itemProducts,
    wearRecordItems: deps.wearRecordItems,
    transactions: deps.auth.transactions,
    storage: deps.imageStorage,
    sanitizer: deps.imageSanitizer,
    createId: deps.createId,
    now,
  };
  app.route(
    '/',
    uploadRoute({ authenticate, storage: deps.imageStorage, sanitizer: deps.imageSanitizer, createId: deps.createId }),
  );
  app.route('/', itemRoute({ ...closet, idempotencyStore: deps.idempotencyStore }));
  app.route('/', productRoute({ ...closet, productSearchers: deps.productSearchers }));
};

/**
 * ジョブ・着用履歴・天気・コーディネート提案のルートを付けます。
 *
 * @param app - API のアプリ
 * @param deps - アプリが使う部品
 * @param context - ルートで共通に使う部品
 */
const mountOutfitRoutes = (app: ApiApp, deps: AppDependencies, { authenticate, now }: RouteContext): void => {
  const weather = { weather: deps.weather, cache: deps.sharedCache, userSettings: deps.auth.userSettings };
  app.route(
    '/',
    jobRoute({
      authenticate,
      rateLimitStore: deps.rateLimitStore,
      store: deps.jobStore,
      queue: deps.jobQueue,
      imageUrlSigner: deps.imageUrlSigner,
      createId: deps.createId,
      now,
    }),
  );
  app.route(
    '/',
    wearRecordRoute({
      ...weather,
      authenticate,
      idempotencyStore: deps.idempotencyStore,
      wearRecords: deps.wearRecords,
      wearRecordItems: deps.wearRecordItems,
      items: deps.items,
      itemImages: deps.itemImages,
      storage: deps.imageStorage,
      imageUrlSigner: deps.imageUrlSigner,
      transactions: deps.auth.transactions,
      now,
    }),
  );
  app.route('/', weatherRoute({ ...weather, authenticate, now }));
  app.route(
    '/',
    suggestionRoute({
      ...weather,
      authenticate,
      rateLimitStore: deps.rateLimitStore,
      jobs: { store: deps.jobStore, queue: deps.jobQueue, createId: deps.createId },
      items: deps.items,
      itemImages: deps.itemImages,
      wearRecords: deps.wearRecords,
      wearRecordItems: deps.wearRecordItems,
      imageUrlSigner: deps.imageUrlSigner,
      now,
    }),
  );
};

/**
 * API のアプリを作ります（#15・#31）。
 * パスはすべて /api から始めます。
 * ミドルウェアの順は、リクエスト ID・ログの文脈 → アクセスログ → セキュリティヘッダー → CORS → 各ルートです。
 * 認証・回数制限・冪等キー・形式の検証は、ルートごとに付けます。
 *
 * @param deps - アプリが使う部品
 * @returns Hono のアプリ
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function createApp(deps: AppDependencies) {
  const app = createBaseApp();

  app.use('*', requestContext(deps.logger, deps.createRequestId));
  app.use('*', accessLog());
  app.use('*', securityHeaders());
  app.use('*', corsPolicy(deps.config.webOrigins));

  const now = deps.now ?? (() => new Date());
  const sessions = new LoginSessionStore(deps.auth.sessionCache, now);
  const authenticate = deps.authenticate ?? sessionAuthenticator({ sessions, webOrigins: deps.config.webOrigins });

  // メンテナンス中は、利用者の API を止める（管理サイト・ヘルスチェック・公開中のコンテンツは止めない）
  app.use('*', maintenanceGuard({ maintenances: deps.maintenances, accounts: deps.admin.accounts, now }));
  app.route('/', healthRoute);
  app.route('/', authRoute({ ...deps.auth, sessions, authenticate, now }));
  const adminSessions = new AdminSessionStore(deps.auth.sessionCache, now);
  const admin = {
    ...deps.admin,
    transactions: deps.auth.transactions,
    sessions: adminSessions,
    authenticateAdmin: adminAuthenticator({ sessions: adminSessions, webOrigins: deps.config.webOrigins }),
    now,
  };
  app.route('/', adminAuthRoute(admin));
  app.route('/', staffRoute(admin));
  app.route('/', maintenanceRoute({ ...admin, maintenances: deps.maintenances }));
  // お知らせ・利用規約・プライバシーポリシー（本文の画像を含む）
  const contents = {
    announcements: deps.announcements,
    announcementRevisions: deps.announcementRevisions,
    policyVersions: deps.policyVersions,
    storage: deps.imageStorage,
    sanitizer: deps.imageSanitizer,
    createId: deps.createId,
    urlSigner: deps.imageUrlSigner,
    publicUrls: deps.publicImageUrls,
  };
  app.route('/', announcementRoute({ ...admin, ...contents }));
  app.route('/', policyRoute({ ...admin, ...contents }));
  app.route('/', contentImageRoute({ ...admin, ...contents }));
  // 公開中のコンテンツは、ログインしていなくても見られる
  app.route('/', publishedContentRoute({ ...contents, accounts: deps.admin.accounts, now }));
  app.route(
    '/',
    adminUserRoute({
      ...admin,
      users: deps.auth.users,
      userProviders: deps.auth.userProviders,
      userSettings: deps.auth.userSettings,
      sessionCache: deps.auth.sessionCache,
    }),
  );
  app.route('/', slackInteractionRoute(admin));
  // デバッグのメニューは、設定で有効にしたときだけつなぐ（ローカル・テストだけ）
  if (deps.config.adminDebug) app.route('/', debugRoute({ ...admin, createId: deps.createId }));
  // ログイン・ログアウト・ログイン中のユーザー・退会のほかの API は、利用停止中なら 403（account_suspended）
  const authenticateActive = every(authenticate, activeUserGuard({ ...deps.auth, now }));
  app.route('/', settingRoute({ ...deps.auth, authenticate: authenticateActive, now }));
  app.route('/', providerRoute({ ...deps.auth, authenticate: authenticateActive, now }));
  mountClosetRoutes(app, deps, { authenticate: authenticateActive, now });
  mountOutfitRoutes(app, deps, { authenticate: authenticateActive, now });

  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  return app;
}

export type App = ReturnType<typeof createApp>;
