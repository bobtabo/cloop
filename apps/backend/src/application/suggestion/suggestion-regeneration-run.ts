/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { BusinessRuleError } from '../../errors/business-rule-error';
import { ConflictError } from '../../errors/conflict-error';
import type { OutfitSuggester } from '../../domain/suggestion/gateway/outfit-suggester';
import {
  isRegenerationTargetOf,
  parseSuggestion,
  regenerationTargets,
  replaceCandidates,
  type SuggestionRegenerationPayload,
  type SuggestionSet,
} from '../../domain/suggestion';
import type { SuggestionRunDto } from './dto/suggestion-run-dto';
import type { SuggestionService } from './suggestion-service';

/**
 * 再提案のジョブの入力の形かを判定します。
 *
 * @param value - 値
 * @returns 入力の形なら true
 */
const isPayload = (value: unknown): value is SuggestionRegenerationPayload =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as SuggestionRegenerationPayload).suggestionId === 'string' &&
  typeof (value as SuggestionRegenerationPayload).regeneration === 'object' &&
  (value as SuggestionRegenerationPayload).regeneration !== null;

/**
 * コーディネート再提案のジョブを処理する UseCase クラスです（#2・#35「再提案・差し替え・元に戻す」）。
 *
 * 元の提案の条件・直前の提案結果・指定（全体／変えるアイテム・残すアイテム／カテゴリー）を AI に渡し、直前の提案結果を更新します。
 * 天気予報は、元の提案に使ったものを使います。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionRegenerationRun {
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
   * 再提案のジョブを処理します。
   *
   * @param dto - 入力の DTO
   * @returns 更新した提案結果
   * @throws NotFoundError 提案結果がなくなったとき（再試行しない）
   * @throws BusinessRuleError 対象の案・アイテムがなくなったとき（削除されたアイテムを含む案もなくなったものとします。invalid_regeneration_target。再試行しない）
   * @throws ConflictError 登録した後に新しい提案結果に変わったとき・AI の呼び出しの間に、提案結果がなくなった・変わったとき（ほかの提案・復帰を上書きしない。再試行しない）
   * @throws ExternalServiceError AI の呼び出し・応答の検証に失敗したとき（再試行する）
   */
  async execute(dto: SuggestionRunDto): Promise<SuggestionSet> {
    const { job } = dto;
    if (!isPayload(job.payload)) {
      throw new Error('再提案のジョブの値の形が違います');
    }
    const { suggestionId, regeneration } = job.payload;
    const { service } = this;
    const { stored, set, owned } = await service.findVerifiedSet(job.userId);
    if (set.suggestionId !== suggestionId) {
      throw new ConflictError('version_conflict', '登録した後に、新しい提案結果に変わりました');
    }
    if (!isRegenerationTargetOf(set.latest, regeneration)) {
      throw new BusinessRuleError('invalid_regeneration_target');
    }
    const { changed, kept } = regenerationTargets(regeneration);
    const input = await service.buildInput(job.userId, {
      condition: set.condition,
      weather: set.weather,
      owned,
      previous: set.latest,
      regeneration,
    });
    const started = Date.now();
    const output = await this.suggester.suggest(input);
    const byCategory = regeneration.pattern === 'category';
    const plan = parseSuggestion(
      output,
      service.rules(owned, [...set.condition.avoidedItemIds, ...changed], kept, !byCategory),
    );
    const regenerated = service.toSuggestion(plan, owned);
    const latest = byCategory ? replaceCandidates(set.latest, regenerated, regeneration.category) : regenerated;
    const updated: SuggestionSet = { ...set, latest };
    await service.replaceSet(job.userId, stored, updated);
    service.logger.info('suggestion_generated', {
      pattern: regeneration.pattern,
      item_count: input.items.length,
      wear_history_count: input.wearHistory.length,
      input_chars: JSON.stringify(input).length,
      ai_duration_ms: Date.now() - started,
      outfit_count: latest.outfits.length,
      candidate_count: latest.candidates.reduce((total, group) => total + group.items.length, 0),
    });
    return updated;
  }
}
