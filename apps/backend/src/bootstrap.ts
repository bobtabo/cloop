/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { randomUUID } from 'node:crypto';

import { createApp } from './app';
import type { AuthorizationServer } from './domain/user/gateway/authorization-server';
import type { ImageUrlSigner } from './domain/image/gateway/image-url-signer';
import type { PublicImageUrlBuilder } from './domain/image/gateway/public-image-url-builder';
import { AuthorizationServerClient } from './infrastructure/gateway/authorization/authorization-server-client';
import { SocialLoginVerifier } from './infrastructure/gateway/common/social-login-verifier';
import { GoogleAdminAuthVerifier } from './infrastructure/gateway/google/google-admin-auth-verifier';
import { SlackRequestVerifier } from './infrastructure/gateway/slack/slack-request-verifier';
import { DrizzleAnnouncementRepository } from './infrastructure/persistence/repository/drizzle-announcement-repository';
import { DrizzleAnnouncementRevisionRepository } from './infrastructure/persistence/repository/drizzle-announcement-revision-repository';
import { DrizzlePolicyVersionRepository } from './infrastructure/persistence/repository/drizzle-policy-version-repository';
import { DrizzleMaintenanceRepository } from './infrastructure/persistence/repository/drizzle-maintenance-repository';
import { DrizzleUserOperationRepository } from './infrastructure/persistence/repository/drizzle-user-operation-repository';
import { DrizzleStaffOperationRepository } from './infrastructure/persistence/repository/drizzle-staff-operation-repository';
import { DrizzleStaffRepository } from './infrastructure/persistence/repository/drizzle-staff-repository';
import { createS3Clients } from './infrastructure/storage/s3/s3-clients';
import { createSqsClient } from './infrastructure/queue/sqs/sqs-client';
import { CloudFrontImageUrlSigner } from './infrastructure/storage/cloudfront/cloud-front-image-url-signer';
import { CloudFrontPublicImageUrlBuilder } from './infrastructure/storage/cloudfront/cloud-front-public-image-url-builder';
import { S3ImageStorage } from './infrastructure/storage/s3/s3-image-storage';
import { S3ImageUrlSigner } from './infrastructure/storage/s3/s3-image-url-signer';
import { S3PublicImageUrlBuilder } from './infrastructure/storage/s3/s3-public-image-url-builder';
import { SqsJobQueue } from './infrastructure/queue/sqs/sqs-job-queue';
import { createValkeyClient } from './infrastructure/storage/valkey/valkey-client';
import { optionalCache } from './support/cache/optional-cache';
import { ValkeyCache } from './infrastructure/storage/valkey/valkey-cache';
import { ApiCallPacer } from './infrastructure/gateway/common/api-call-pacer';
import { RakutenProductSearcher } from './infrastructure/gateway/rakuten/rakuten-product-searcher';
import { StubProductSearcher } from './infrastructure/gateway/stub/stub-product-searcher';
import { YahooProductSearcher } from './infrastructure/gateway/yahoo/yahoo-product-searcher';
import { OpenMeteoWeatherProvider } from './infrastructure/gateway/open-meteo/open-meteo-weather-provider';
import { ValkeyIdempotencyStore } from './infrastructure/storage/valkey/valkey-idempotency-store';
import { ValkeyRateLimitStore } from './infrastructure/storage/valkey/valkey-rate-limit-store';
import { ValkeyJobStore } from './infrastructure/storage/valkey/valkey-job-store';
import { type Config, loadConfig } from './infrastructure/config';
import { ExternalServiceError } from './errors/external-service-error';
import { createExternalFetch, type ExternalFetch } from './infrastructure/gateway/common/external-fetch';
import type { ProductSearcher } from './domain/product/gateway/product-searcher';
import type { RateLimitStore } from './support/cache/rate-limit-store';
import { JpegSanitizer } from './infrastructure/image/jpeg-sanitizer';
import { createLogger } from './infrastructure/logging/logger';
import { serializeError } from './support/logging/serialize-error';
import { DrizzleItemImageRepository } from './infrastructure/persistence/repository/drizzle-item-image-repository';
import { DrizzleItemProductRepository } from './infrastructure/persistence/repository/drizzle-item-product-repository';
import { DrizzleItemRepository } from './infrastructure/persistence/repository/drizzle-item-repository';
import { DrizzleWearRecordItemRepository } from './infrastructure/persistence/repository/drizzle-wear-record-item-repository';
import { DrizzleWearRecordRepository } from './infrastructure/persistence/repository/drizzle-wear-record-repository';
import { DrizzleUserProviderRepository } from './infrastructure/persistence/repository/drizzle-user-provider-repository';
import { DrizzleUserRepository } from './infrastructure/persistence/repository/drizzle-user-repository';
import { DrizzleUserSettingRepository } from './infrastructure/persistence/repository/drizzle-user-setting-repository';
import { createDatabase } from './infrastructure/persistence/database';
import { DrizzleTransactionRunner } from './infrastructure/persistence/drizzle-transaction-runner';

/** Valkey の接続のエラーを、ログに出しすぎないための間隔（ミリ秒）。 */
const VALKEY_ERROR_LOG_INTERVAL_MS = 30_000;

/**
 * 設定を読み込み、API とワーカーが共通で使う部品を組み立てます。
 * DB・Valkey は、最初に使うときに接続します（ヘルスチェックや、使わない API では接続しません）。
 *
 * @returns 設定・ロガー・DB・Valkey・AWS などの部品
 */
export async function bootstrapInfrastructure() {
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
    // 使えない間は、キャッシュなしで動く（#23）、ログは間隔を空けて出す
    const now = Date.now();
    if (now - lastValkeyErrorAt < VALKEY_ERROR_LOG_INTERVAL_MS) return;
    lastValkeyErrorAt = now;
    logger.warn('valkey_error', { error: serializeError(error) });
  });

  const database = createDatabase(config.db);
  const s3 = createS3Clients(config.aws);
  const imageUrlSigner: ImageUrlSigner = config.cloudFront
    ? new CloudFrontImageUrlSigner(config.cloudFront)
    : new S3ImageUrlSigner(s3.s3Public, config.aws.imagesBucket);
  // 公開中のコンテンツの画像は、CloudFront の公開のパスから署名なしで配信する（ローカルは S3 の署名付き URL で代わりにする）
  const publicImageUrls: PublicImageUrlBuilder = config.cloudFront
    ? new CloudFrontPublicImageUrlBuilder(config.cloudFront.domain)
    : new S3PublicImageUrlBuilder(imageUrlSigner);

  return {
    config,
    logger,
    valkey,
    database,
    transactions: new DrizzleTransactionRunner(database.db),
    s3,
    imageStorage: new S3ImageStorage(s3, config.aws.imagesBucket),
    imageUrlSigner,
    publicImageUrls,
    imageSanitizer: new JpegSanitizer(),
    jobStore: new ValkeyJobStore(valkey),
    jobQueue: new SqsJobQueue(createSqsClient(config.aws), config.aws.jobsQueueUrl),
    createId: randomUUID,
  };
}

export type Infrastructure = Awaited<ReturnType<typeof bootstrapInfrastructure>>;

/**
 * 認可サーバーの設定が無いときの偽物を作ります（呼ぶと 503 にします）。
 *
 * @returns 認可サーバーの偽物
 */
const authServerNotConfigured = () =>
  Promise.reject(new ExternalServiceError('auth_server', { message: 'auth_server_not_configured' }));

/**
 * 認可サーバーの設定が無いとき（ローカル）。
 * ログインは 503 にする。
 */
const unconfiguredAuthorizationServer: AuthorizationServer = {
  issue: authServerNotConfigured,
  verify: authServerNotConfigured,
};

/**
 * 商品検索のサービスを、検索する順（楽天市場 → Yahoo!ショッピング、#35）に作ります。
 * キーが無いサービス（ローカル・テスト）は、外部に送らない偽物（スタブ）にします。
 *
 * @param infra - 共通の部品
 * @param externalFetch - 外部 API の呼び出し
 * @param paceStore - 呼び出しの間隔の数え先
 * @returns 商品検索のサービスの一覧
 */
function productSearchers(
  infra: Awaited<ReturnType<typeof bootstrapInfrastructure>>,
  externalFetch: ExternalFetch,
  paceStore: RateLimitStore,
): ProductSearcher[] {
  const { rakuten, yahoo, timeoutMs } = infra.config.productSearch;
  const deps = { fetch: externalFetch, pacer: new ApiCallPacer(paceStore, infra.logger) };
  if (!rakuten || !yahoo) infra.logger.warn('product_search_stub_enabled', { rakuten: !!rakuten, yahoo: !!yahoo });
  return [
    rakuten
      ? new RakutenProductSearcher(deps, { ...rakuten, timeoutMs })
      : new StubProductSearcher('rakuten', infra.logger),
    yahoo ? new YahooProductSearcher(deps, { ...yahoo, timeoutMs }) : new StubProductSearcher('yahoo', infra.logger),
  ];
}

/**
 * API のアプリを作ります（Lambda・ローカルの Node.js の共通の入口）。
 *
 * @returns アプリと共通の部品
 */
export async function bootstrap() {
  const infra = await bootstrapInfrastructure();
  const externalFetch = createExternalFetch(infra.logger);
  const authServer = infra.config.authServer
    ? new AuthorizationServerClient({ fetch: externalFetch, logger: infra.logger }, infra.config.authServer)
    : null;
  if (!authServer) infra.logger.warn('auth_server_not_configured');
  const transactions = infra.transactions;
  const app = createApp({
    config: infra.config,
    logger: infra.logger,
    rateLimitStore: new ValkeyRateLimitStore(infra.valkey),
    idempotencyStore: new ValkeyIdempotencyStore(infra.valkey),
    auth: {
      verifier: new SocialLoginVerifier({ fetch: externalFetch, logger: infra.logger }, infra.config.socialLogin),
      authorizationServer: authServer ?? unconfiguredAuthorizationServer,
      users: new DrizzleUserRepository(transactions),
      userProviders: new DrizzleUserProviderRepository(transactions),
      userSettings: new DrizzleUserSettingRepository(transactions),
      transactions,
      sessionCache: new ValkeyCache(infra.valkey),
      jobQueue: infra.jobQueue,
    },
    admin: {
      verifier: new GoogleAdminAuthVerifier({ fetch: externalFetch, logger: infra.logger }, infra.config.adminGoogle),
      accounts: new DrizzleStaffRepository(transactions),
      operations: new DrizzleStaffOperationRepository(transactions),
      userOperations: new DrizzleUserOperationRepository(transactions),
      chatVerifier: infra.config.slack ? new SlackRequestVerifier(infra.config.slack.signingSecret) : null,
      jobQueue: infra.jobQueue,
    },
    maintenances: new DrizzleMaintenanceRepository(transactions),
    announcements: new DrizzleAnnouncementRepository(transactions),
    announcementRevisions: new DrizzleAnnouncementRevisionRepository(transactions),
    policyVersions: new DrizzlePolicyVersionRepository(transactions),
    imageStorage: infra.imageStorage,
    imageSanitizer: infra.imageSanitizer,
    items: new DrizzleItemRepository(transactions),
    itemImages: new DrizzleItemImageRepository(transactions),
    itemProducts: new DrizzleItemProductRepository(transactions),
    wearRecords: new DrizzleWearRecordRepository(transactions),
    wearRecordItems: new DrizzleWearRecordItemRepository(transactions),
    imageUrlSigner: infra.imageUrlSigner,
    publicImageUrls: infra.publicImageUrls,
    jobStore: infra.jobStore,
    jobQueue: infra.jobQueue,
    productSearchers: productSearchers(infra, externalFetch, new ValkeyRateLimitStore(infra.valkey)),
    weather: new OpenMeteoWeatherProvider({ fetch: externalFetch, now: () => new Date() }),
    sharedCache: optionalCache(new ValkeyCache(infra.valkey), infra.logger),
    createId: infra.createId,
  });
  return { app, ...infra };
}
