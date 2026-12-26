import { bootstrapInfrastructure } from './bootstrap';
import type { ItemImageAnalyzer } from './domain/item-analysis/gateway/item-image-analyzer';
import { createAccountCleanupWorker } from './application/job/account-cleanup';
import { createJobWorker, type JobHandlers } from './application/job/worker';
import { analyzeItemImages } from './application/usecase/item-analysis/item-analyses';
import { createGeminiClient } from './infrastructure/ai/gemini-client';
import { GeminiItemImageAnalyzer } from './infrastructure/ai/gemini-item-image-analyzer';
import { StubItemImageAnalyzer } from './infrastructure/ai/stub-item-image-analyzer';
import { ValkeyCache } from './infrastructure/cache/valkey';
import { createExternalFetch } from './infrastructure/external/fetch';
import { DrizzleUserRepository } from './infrastructure/persistence/drizzle-user-repository';
import { JpegImageProcessor } from './infrastructure/image/jpeg-image-processor';
import { createSqsHandler } from './presentation/worker/sqs-handler';

const infra = await bootstrapInfrastructure();

// Gemini API のキーが無いとき（ローカル・テスト）は、外部に画像を送らない偽物を使う（#35）
const analyzer: ItemImageAnalyzer = infra.config.gemini
  ? new GeminiItemImageAnalyzer(
      createGeminiClient({ fetch: createExternalFetch(infra.logger), logger: infra.logger }, infra.config.gemini),
    )
  : new StubItemImageAnalyzer(infra.logger);
if (!infra.config.gemini) infra.logger.warn('ai_stub_enabled', { reason: 'GEMINI_API_KEY がありません' });

/** ジョブの種類ごとの処理。提案・再提案は #137 で足す。 */
const handlers: JobHandlers = {
  item_analysis: (job) =>
    analyzeItemImages(
      {
        storage: infra.imageStorage,
        sanitizer: infra.imageSanitizer,
        processor: new JpegImageProcessor(),
        analyzer,
        createId: infra.createId,
        logger: infra.logger,
      },
      job,
    ),
};

/** SQS → ワーカーの Lambda の入口（LocalStack・AWS）。 */
export const handler = createSqsHandler({
  processJob: createJobWorker(
    { store: infra.jobStore, handlers, logger: infra.logger },
    { maxReceiveCount: infra.config.jobs.maxReceiveCount, leaseSeconds: infra.config.jobs.leaseSeconds },
  ),
  cleanupAccount: createAccountCleanupWorker(
    {
      users: new DrizzleUserRepository(infra.transactions),
      storage: infra.imageStorage,
      keys: new ValkeyCache(infra.valkey),
      logger: infra.logger,
    },
    { maxReceiveCount: infra.config.jobs.maxReceiveCount },
  ),
  queue: infra.jobQueue,
  logger: infra.logger,
});
