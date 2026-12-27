/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { bootstrapInfrastructure } from './bootstrap';
import type { ItemImageAnalyzer } from './domain/item-analysis/gateway/item-image-analyzer';
import { AccountCleanup } from './application/job/account-cleanup';
import { AccountCleanupService } from './application/job/account-cleanup-service';
import { ItemAnalysisRunDto } from './application/item-analysis/dto/item-analysis-run-dto';
import { ItemAnalysisRun } from './application/item-analysis/item-analysis-run';
import { ItemAnalysisService } from './application/item-analysis/item-analysis-service';
import { type JobHandlers, JobRun } from './application/job/job-run';
import { GeminiClient } from './infrastructure/gateway/gemini/gemini-client';
import { GeminiItemImageAnalyzer } from './infrastructure/gateway/gemini/gemini-item-image-analyzer';
import { StubItemImageAnalyzer } from './infrastructure/gateway/stub/stub-item-image-analyzer';
import { ValkeyCache } from './infrastructure/storage/valkey/valkey-cache';
import { createExternalFetch } from './infrastructure/gateway/common/external-fetch';
import { DrizzleUserRepository } from './infrastructure/persistence/repository/drizzle-user-repository';
import { JpegImageProcessor } from './infrastructure/image/jpeg-image-processor';
import { createSqsJobHandler } from './presentation/job/sqs-job-handler';

const infra = await bootstrapInfrastructure();

// Gemini API のキーが無いとき（ローカル・テスト）は、外部に画像を送らない偽物を使う（#35）
const analyzer: ItemImageAnalyzer = infra.config.gemini
  ? new GeminiItemImageAnalyzer(
      new GeminiClient({ fetch: createExternalFetch(infra.logger), logger: infra.logger }, infra.config.gemini),
    )
  : new StubItemImageAnalyzer(infra.logger);
if (!infra.config.gemini) infra.logger.warn('ai_stub_enabled', { reason: 'GEMINI_API_KEY がありません' });

/** ジョブの種類ごとの処理。提案・再提案は #137 で足す。 */
const handlers: JobHandlers = {
  item_analysis: (job) =>
    new ItemAnalysisRun(
      new ItemAnalysisService({
        storage: infra.imageStorage,
        sanitizer: infra.imageSanitizer,
        processor: new JpegImageProcessor(),
        analyzer,
        createId: infra.createId,
      }),
      infra.logger,
    ).execute(new ItemAnalysisRunDto(job)),
};

/** SQS → ワーカーの Lambda の入口（LocalStack・AWS）。 */
export const handler = createSqsJobHandler({
  jobRun: new JobRun(
    { store: infra.jobStore, handlers, logger: infra.logger },
    { maxReceiveCount: infra.config.jobs.maxReceiveCount, leaseSeconds: infra.config.jobs.leaseSeconds },
  ),
  accountCleanup: new AccountCleanup(
    new AccountCleanupService({
      users: new DrizzleUserRepository(infra.transactions),
      storage: infra.imageStorage,
      cache: new ValkeyCache(infra.valkey),
    }),
    infra.logger,
    { maxReceiveCount: infra.config.jobs.maxReceiveCount },
  ),
  queue: infra.jobQueue,
  logger: infra.logger,
});
