/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { bootstrapInfrastructure } from './bootstrap';
import type { ItemImageAnalyzer } from './domain/item-analysis/gateway/item-image-analyzer';
import type { OutfitSuggester } from './domain/suggestion/gateway/outfit-suggester';
import { AdminService } from './application/admin/admin-service';
import { ApprovalMessageUpdate } from './application/admin/approval-message-update';
import { ApprovalRequestNotify } from './application/admin/approval-request-notify';
import { ChatApproval } from './application/admin/chat-approval';
import { AccountCleanup } from './application/job/account-cleanup';
import type { ChatNotifier } from './domain/notification/gateway/chat-notifier';
import { SlackChatNotifier } from './infrastructure/gateway/slack/slack-chat-notifier';
import { StubChatNotifier } from './infrastructure/gateway/stub/stub-chat-notifier';
import { DrizzleStaffOperationRepository } from './infrastructure/persistence/repository/drizzle-staff-operation-repository';
import { DrizzleStaffRepository } from './infrastructure/persistence/repository/drizzle-staff-repository';
import { AccountCleanupService } from './application/job/account-cleanup-service';
import { ItemAnalysisRunDto } from './application/item-analysis/dto/item-analysis-run-dto';
import { ItemAnalysisRun } from './application/item-analysis/item-analysis-run';
import { ItemAnalysisService } from './application/item-analysis/item-analysis-service';
import { type JobHandlers, JobRun } from './application/job/job-run';
import { SuggestionRunDto } from './application/suggestion/dto/suggestion-run-dto';
import { SuggestionRegenerationRun } from './application/suggestion/suggestion-regeneration-run';
import { SuggestionRun } from './application/suggestion/suggestion-run';
import { SuggestionService } from './application/suggestion/suggestion-service';
import { GeminiClient } from './infrastructure/gateway/gemini/gemini-client';
import { GeminiItemImageAnalyzer } from './infrastructure/gateway/gemini/gemini-item-image-analyzer';
import { GeminiOutfitSuggester } from './infrastructure/gateway/gemini/gemini-outfit-suggester';
import { OpenMeteoWeatherProvider } from './infrastructure/gateway/open-meteo/open-meteo-weather-provider';
import { StubItemImageAnalyzer } from './infrastructure/gateway/stub/stub-item-image-analyzer';
import { StubOutfitSuggester } from './infrastructure/gateway/stub/stub-outfit-suggester';
import { ValkeyCache } from './infrastructure/storage/valkey/valkey-cache';
import { createExternalFetch } from './infrastructure/gateway/common/external-fetch';
import { DrizzleItemImageRepository } from './infrastructure/persistence/repository/drizzle-item-image-repository';
import { DrizzleItemRepository } from './infrastructure/persistence/repository/drizzle-item-repository';
import { DrizzleUserRepository } from './infrastructure/persistence/repository/drizzle-user-repository';
import { DrizzleUserSettingRepository } from './infrastructure/persistence/repository/drizzle-user-setting-repository';
import { DrizzleWearRecordItemRepository } from './infrastructure/persistence/repository/drizzle-wear-record-item-repository';
import { DrizzleWearRecordRepository } from './infrastructure/persistence/repository/drizzle-wear-record-repository';
import { optionalCache } from './support/cache/optional-cache';
import { JpegImageProcessor } from './infrastructure/image/jpeg-image-processor';
import { createSqsJobHandler } from './presentation/job/sqs-job-handler';

const infra = await bootstrapInfrastructure();

// Gemini API のキーが無いとき（ローカル・テスト）は、外部に送らない偽物を使う（#35）
const externalFetch = createExternalFetch(infra.logger);
const gemini = infra.config.gemini
  ? new GeminiClient({ fetch: externalFetch, logger: infra.logger }, infra.config.gemini)
  : null;
const analyzer: ItemImageAnalyzer = gemini
  ? new GeminiItemImageAnalyzer(gemini)
  : new StubItemImageAnalyzer(infra.logger);
const suggester: OutfitSuggester = gemini ? new GeminiOutfitSuggester(gemini) : new StubOutfitSuggester(infra.logger);

/**
 * 提案の Service を作ります。
 *
 * @returns 提案の Service
 */
const suggestionService = () =>
  new SuggestionService({
    cache: optionalCache(new ValkeyCache(infra.valkey), infra.logger),
    items: new DrizzleItemRepository(infra.transactions),
    itemImages: new DrizzleItemImageRepository(infra.transactions),
    userSettings: new DrizzleUserSettingRepository(infra.transactions),
    wearRecords: new DrizzleWearRecordRepository(infra.transactions),
    wearRecordItems: new DrizzleWearRecordItemRepository(infra.transactions),
    weather: new OpenMeteoWeatherProvider({ fetch: externalFetch, now: () => new Date() }),
    imageUrlSigner: infra.imageUrlSigner,
    now: () => new Date(),
    logger: infra.logger,
  });
if (!infra.config.gemini) infra.logger.warn('ai_stub_enabled', { reason: 'GEMINI_API_KEY がありません' });

// Slack App の設定が無いとき（ローカル・テスト）は、通知を送らずログに出す（#230）
const chatNotifier: ChatNotifier = infra.config.slack
  ? new SlackChatNotifier(externalFetch, infra.config.slack)
  : new StubChatNotifier(infra.logger);
const adminService = new AdminService({
  accounts: new DrizzleStaffRepository(infra.transactions),
  operations: new DrizzleStaffOperationRepository(infra.transactions),
  now: () => new Date(),
  logger: infra.logger,
});

/** ジョブの種類ごとの処理。 */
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
  suggestion: (job) => new SuggestionRun(suggestionService(), suggester).execute(new SuggestionRunDto(job)),
  suggestion_regeneration: (job) =>
    new SuggestionRegenerationRun(suggestionService(), suggester).execute(new SuggestionRunDto(job)),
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
  approvalRequestNotify: new ApprovalRequestNotify(adminService, chatNotifier, infra.transactions),
  chatApproval: new ChatApproval(adminService, infra.transactions, chatNotifier),
  approvalMessageUpdate: new ApprovalMessageUpdate(adminService, chatNotifier),
  queue: infra.jobQueue,
  logger: infra.logger,
});
