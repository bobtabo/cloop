/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';

import type { Suggestion, SuggestionCondition } from './suggestion';

/**
 * 再提案の指定（#35「再提案・差し替え・元に戻す」）。
 *
 * - all：全体を、直前の結果と違う案で出し直す
 * - change_items：指定した案のアイテムを変える（指定したアイテムを含めない）
 * - keep_items：指定した案のアイテムを残す（指定したアイテムを必ず含める）
 * - category：指定したカテゴリーの候補だけを出し直す（ほかは直前の結果のまま）
 */
export type SuggestionRegeneration =
  | { pattern: 'all' }
  | { pattern: 'change_items' | 'keep_items'; outfitIndex: number; itemIds: number[] }
  | { pattern: 'category'; category: Category };

/** 提案のジョブに渡す値。 */
export type SuggestionPayload = { condition: SuggestionCondition };

/** 再提案のジョブに渡す値。 */
export type SuggestionRegenerationPayload = { suggestionId: string; regeneration: SuggestionRegeneration };

/**
 * 再提案の対象（案の番号・アイテム）が、直前の提案結果にあるかを判定します。
 *
 * @param suggestion - 直前の提案結果
 * @param regeneration - 再提案の指定
 * @returns 対象があれば true（全体・カテゴリーの出し直しは、いつも true）
 */
export function isRegenerationTargetOf(suggestion: Suggestion, regeneration: SuggestionRegeneration): boolean {
  if (regeneration.pattern === 'all' || regeneration.pattern === 'category') return true;
  const outfit = suggestion.outfits[regeneration.outfitIndex];
  return outfit !== undefined && regeneration.itemIds.every((id) => outfit.items.some((item) => item.id === id));
}

/**
 * 再提案の指定から、含めてはいけないアイテム（変えるアイテム）と、案に必ず含めるアイテム（残すアイテム）を求めます。
 *
 * @param regeneration - 再提案の指定
 * @returns 含めてはいけないアイテムと、案に必ず含めるアイテム
 */
export function regenerationTargets(regeneration: SuggestionRegeneration): { changed: number[]; kept: number[] } {
  if (regeneration.pattern === 'change_items') return { changed: regeneration.itemIds, kept: [] };
  if (regeneration.pattern === 'keep_items') return { changed: [], kept: regeneration.itemIds };
  return { changed: [], kept: [] };
}

/**
 * カテゴリーの候補だけを出し直した結果にします（全身のコーディネートとほかのカテゴリーは、直前の結果のままにします）。
 *
 * @param previous - 直前の提案結果
 * @param regenerated - 出し直した結果
 * @param category - 出し直したカテゴリー
 * @returns 新しい提案結果
 */
export function replaceCandidates(previous: Suggestion, regenerated: Suggestion, category: Category): Suggestion {
  const groups = [
    ...previous.candidates.filter((group) => group.category !== category),
    ...regenerated.candidates.filter((group) => group.category === category),
  ];
  return {
    outfits: previous.outfits,
    candidates: Category.codes.flatMap((code) => groups.filter((group) => group.category === code)),
  };
}
