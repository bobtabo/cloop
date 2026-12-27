/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';

import type { OutfitSuggester } from '../../../domain/suggestion/gateway/outfit-suggester';
import { SUGGESTION_CANDIDATE_COUNT, type SuggestionInput } from '../../../domain/suggestion';
import type { Logger } from '../../../support/logging/logger';

/**
 * コーディネート提案の偽物（ローカル・テスト用。Gemini API のキーが無いときに使う。#35）のクラスです。
 *
 * 外部に送らず、使えるアイテムからカテゴリーごとに 1 つずつ選んだ案を 1 つと、カテゴリーごとの候補を返します。
 * 避けたいアイテム・再提案で変えるアイテムは使わず、残すアイテムは必ず含めます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StubOutfitSuggester implements OutfitSuggester {
  /**
   * コンストラクタです。
   *
   * @param logger - ロガー
   */
  constructor(private readonly logger?: Logger) {}

  /**
   * {@inheritDoc OutfitSuggester.suggest}
   */
  suggest(input: SuggestionInput): Promise<unknown> {
    const { regeneration } = input;
    this.logger?.info('ai_stub', { purpose: regeneration ? 'suggestion_regeneration' : 'suggestion' });
    const changed = new Set(regeneration?.pattern === 'change_items' ? regeneration.itemIds : []);
    const kept = regeneration?.pattern === 'keep_items' ? regeneration.itemIds : [];
    const avoided = new Set(input.condition.avoidedItemIds);
    const usable = input.items.filter((item) => !avoided.has(item.id) && !changed.has(item.id));
    const keptItems = input.items.filter((item) => kept.includes(item.id));
    const outfit = Category.codes.flatMap((category) => {
      const keptInCategory = keptItems.filter((item) => item.category === category);
      if (keptInCategory.length > 0) return keptInCategory.map((item) => item.id);
      const first = usable.find((item) => item.category === category);
      return first ? [first.id] : [];
    });
    return Promise.resolve({
      outfits:
        outfit.length > 0 ? [{ item_ids: outfit, reason: '天気と条件に合わせた組み合わせです（提案の偽物）。' }] : [],
      candidates: Category.codes.flatMap((category) => {
        const itemIds = usable
          .filter((item) => item.category === category)
          .slice(0, SUGGESTION_CANDIDATE_COUNT)
          .map((item) => item.id);
        return itemIds.length > 0 ? [{ category, item_ids: itemIds }] : [];
      }),
    });
  }
}
