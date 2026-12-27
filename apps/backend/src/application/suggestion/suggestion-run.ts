/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { BusinessRuleError } from '../../errors/business-rule-error';
import type { OutfitSuggester } from '../../domain/suggestion/gateway/outfit-suggester';
import { parseSuggestion, type SuggestionPayload, type SuggestionSet } from '../../domain/suggestion';
import type { SuggestionRunDto } from './dto/suggestion-run-dto';
import type { SuggestionService } from './suggestion-service';

/**
 * 提案のジョブの入力の形かを判定します。
 *
 * @param value - 値
 * @returns 入力の形なら true
 */
const isPayload = (value: unknown): value is SuggestionPayload =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as SuggestionPayload).condition === 'object' &&
  (value as SuggestionPayload).condition !== null;

/**
 * コーディネート提案のジョブを処理する UseCase クラスです（#2・#35「AI コーディネート提案・再提案」）。
 *
 * 1. 保有中の全アイテム（属性だけ）・天気予報・利用設定・着用履歴（新しい順に上限まで）・条件を AI に渡します
 * 2. 応答を確かめ、使えないアイテム・避けたいアイテムを含む案を除きます（案が 1 つも残らなければ再試行します）
 * 3. ユーザーの提案結果（初回と直前の 1 組）を置き換えます
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionRun {
  /**
   * コンストラクタです。
   *
   * @param service - 提案の Service
   * @param suggester - AI コーディネート提案
   */
  constructor(
    private readonly service: SuggestionService,
    private readonly suggester: OutfitSuggester,
  ) {}

  /**
   * 提案のジョブを処理します。
   *
   * @param dto - 入力の DTO
   * @returns 提案結果
   * @throws BusinessRuleError 保有中のアイテムがない（invalid_item）・対象日が過ぎた（date_out_of_range）とき（再試行しない）
   * @throws ExternalServiceError 天気予報・AI の呼び出し・応答の検証に失敗したとき（再試行する）
   */
  async execute(dto: SuggestionRunDto): Promise<SuggestionSet> {
    const { job } = dto;
    if (!isPayload(job.payload)) {
      throw new Error('提案のジョブの値の形が違います');
    }
    const { condition } = job.payload;
    const { service } = this;
    service.assertTargetDate(condition.targetDate);
    const owned = await service.ownedItems(job.userId);
    if (owned.items.length === 0) {
      throw new BusinessRuleError('invalid_item', '提案に使えるアイテムがありません');
    }
    const weather = await service.forecast(condition);
    const input = await service.buildInput(job.userId, {
      condition,
      weather,
      owned,
      previous: null,
      regeneration: null,
    });
    const started = Date.now();
    const output = await this.suggester.suggest(input);
    const plan = parseSuggestion(output, service.rules(owned, condition.avoidedItemIds, [], true));
    const suggestion = service.toSuggestion(plan, owned);
    const set: SuggestionSet = { suggestionId: job.jobId, condition, weather, initial: suggestion, latest: suggestion };
    await service.saveSet(job.userId, set);
    service.logger.info('suggestion_generated', {
      pattern: 'initial',
      item_count: input.items.length,
      wear_history_count: input.wearHistory.length,
      input_chars: JSON.stringify(input).length,
      ai_duration_ms: Date.now() - started,
      outfit_count: suggestion.outfits.length,
      candidate_count: suggestion.candidates.reduce((total, group) => total + group.items.length, 0),
    });
    return set;
  }
}
