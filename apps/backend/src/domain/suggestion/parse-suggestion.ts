/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';

import { InvalidAiOutputError } from '../../errors/invalid-ai-output-error';
import { SUGGESTION_CANDIDATE_COUNT, SUGGESTION_OUTFIT_COUNT } from './suggestion';
import type { SuggestionPlan } from './suggestion-plan';

/** AI の応答を確かめる決まり（#35「存在しない・論理削除済み・除外のアイテム」）。 */
export type SuggestionRules = {
  /** 提案に使えるアイテム（本人の保有中のアイテム。ID → カテゴリー）。 */
  items: ReadonlyMap<number, Category>;
  /** 含めてはいけないアイテム（避けたいアイテム・再提案で変えるアイテム）。 */
  excluded: ReadonlySet<number>;
  /** 案に必ず含めるアイテム（再提案で残すアイテム）。 */
  required: ReadonlySet<number>;
  /** 全身のコーディネートが 1 案もなければ、生成し直すか（カテゴリーの候補の出し直しでは、案を使わないため false）。 */
  requireOutfits: boolean;
};

/**
 * 値がオブジェクト（配列・null を除く）かを判定します。
 *
 * @param value - 値
 * @returns オブジェクトなら true
 */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * アイテム ID の配列を確かめ、重なりを除きます。
 *
 * @param value - AI が返した値
 * @param field - 項目の名前（エラーの位置）
 * @returns アイテム ID の配列
 * @throws InvalidAiOutputError 整数の配列でないとき
 */
function toItemIds(value: unknown, field: string): number[] {
  if (!Array.isArray(value) || !value.every((id) => Number.isSafeInteger(id))) {
    throw new InvalidAiOutputError(`${field} が整数の配列ではありません`);
  }
  return [...new Set(value as number[])];
}

/**
 * AI の応答を確かめて、アイテム ID だけの提案にします（#35「AI 入出力制御」）。
 *
 * - 形（配列・整数・区分値・提案理由）が違えば、生成し直します
 * - 使えない（存在しない・ほかのユーザーの・論理削除済みの）アイテム・含めてはいけないアイテムを含む案、残すアイテムを含まない案は除きます
 * - 候補からは、使えない・含めてはいけない・カテゴリーの違うアイテムを除きます
 * - 除いた結果、全身のコーディネートが 1 案も残らなければ、生成し直します
 *
 * @param output - AI の応答の JSON
 * @param rules - 確かめる決まり
 * @returns アイテム ID だけの提案
 * @throws InvalidAiOutputError 応答が決めた形でないとき・使える案がないとき（ジョブを再試行する）
 */
export function parseSuggestion(output: unknown, rules: SuggestionRules): SuggestionPlan {
  if (!isRecord(output) || !Array.isArray(output.outfits) || !Array.isArray(output.candidates)) {
    throw new InvalidAiOutputError('応答に outfits・candidates の配列がありません');
  }
  const usable = (id: number) => rules.items.has(id) && !rules.excluded.has(id);

  const outfits = output.outfits.flatMap((outfit: unknown, index) => {
    if (!isRecord(outfit) || typeof outfit.reason !== 'string' || outfit.reason.trim() === '') {
      throw new InvalidAiOutputError(`outfits[${index}] に提案理由がありません`);
    }
    const itemIds = toItemIds(outfit.item_ids, `outfits[${index}].item_ids`);
    const valid =
      itemIds.length > 0 && itemIds.every(usable) && [...rules.required].every((id) => itemIds.includes(id));
    return valid ? [{ itemIds, reason: outfit.reason.trim() }] : [];
  });

  const grouped = new Map<Category, number[]>();
  output.candidates.forEach((group: unknown, index) => {
    if (!isRecord(group) || !Category.is(group.category)) {
      throw new InvalidAiOutputError(`candidates[${index}].category が区分値ではありません`);
    }
    const category = group.category;
    const itemIds = toItemIds(group.item_ids, `candidates[${index}].item_ids`).filter(
      (id) => usable(id) && rules.items.get(id) === category,
    );
    grouped.set(category, [...new Set([...(grouped.get(category) ?? []), ...itemIds])]);
  });
  const candidates = Category.codes.flatMap((category) => {
    const itemIds = (grouped.get(category) ?? []).slice(0, SUGGESTION_CANDIDATE_COUNT);
    return itemIds.length > 0 ? [{ category, itemIds }] : [];
  });

  if (rules.requireOutfits && outfits.length === 0) {
    throw new InvalidAiOutputError('条件に合う全身のコーディネートがありません');
  }
  return { outfits: outfits.slice(0, SUGGESTION_OUTFIT_COUNT), candidates };
}
