import { randomUUID } from 'node:crypto';

import { createApp } from './app';
import type { ImageUrlSigner } from './application/port/image-storage';
import { createAwsClients } from './infrastructure/aws/clients';
import { CloudFrontImageUrlSigner, S3ImageStorage, S3ImageUrlSigner } from './infrastructure/aws/s3-image-storage';
import { SqsJobQueue } from './infrastructure/aws/sqs-job-queue';
import { createValkeyClient, ValkeyIdempotencyStore, ValkeyRateLimitStore } from './infrastructure/cache/valkey';
import { ValkeyJobStore } from './infrastructure/cache/valkey-job-store';
import { type Config, loadConfig } from './infrastructure/config';
import { JpegSanitizer } from './infrastructure/image/jpeg-sanitizer';
import { createLogger, serializeError } from './infrastructure/logging/logger';
import { createDatabase, DrizzleTransactionRunner } from './infrastructure/persistence/database';
import { rejectAllAuthenticator } from './presentation/middleware/authenticate';

/** Valkey の接続のエラーを、ログに出しすぎないための間隔（ミリ秒）。 */
const VALKEY_ERROR_LOG_INTERVAL_MS = 30_000;

/**
 * 設定を読み込み、API とワーカーが共通で使う部品を組み立てる。
 * DB・Valkey は、最初に使うときに接続する（ヘルスチェックや、使わない API では接続しない）。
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
    // 使えない間は、キャッシュなしで動く（#23）。ログは間隔を空けて出す
    const now = Date.now();
    if (now - lastValkeyErrorAt < VALKEY_ERROR_LOG_INTERVAL_MS) return;
    lastValkeyErrorAt = now;
    logger.warn('valkey_error', { error: serializeError(error) });
  });

  const database = createDatabase(config.db);
  const aws = createAwsClients(config.aws);
  const imageUrlSigner: ImageUrlSigner = config.cloudFront
    ? new CloudFrontImageUrlSigner(config.cloudFront)
    : new S3ImageUrlSigner(aws.s3Public, config.aws.imagesBucket);

  return {
    config,
    logger,
    valkey,
    database,
    transactions: new DrizzleTransactionRunner(database.db),
    aws,
    imageStorage: new S3ImageStorage(aws, config.aws.imagesBucket),
    imageUrlSigner,
    imageSanitizer: new JpegSanitizer(),
    jobStore: new ValkeyJobStore(valkey),
    jobQueue: new SqsJobQueue(aws.sqs, config.aws.jobsQueueUrl),
    createId: randomUUID,
  };
}

export type Infrastructure = Awaited<ReturnType<typeof bootstrapInfrastructure>>;

/** API のアプリを作る（Lambda・ローカルの Node.js の共通の入口）。 */
export async function bootstrap() {
  const infra = await bootstrapInfrastructure();
  const app = createApp({
    config: infra.config,
    logger: infra.logger,
    rateLimitStore: new ValkeyRateLimitStore(infra.valkey),
    idempotencyStore: new ValkeyIdempotencyStore(infra.valkey),
    // 認証（JWT の検証）は #130 で組み込む。それまでは認証が要る API はすべて 401
    authenticate: rejectAllAuthenticator,
    imageStorage: infra.imageStorage,
    imageUrlSigner: infra.imageUrlSigner,
    jobStore: infra.jobStore,
    jobQueue: infra.jobQueue,
    createId: infra.createId,
  });
  return { app, ...infra };
}
