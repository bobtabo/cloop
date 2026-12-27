/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';

import type { Suggestion, SuggestedItem } from './suggestion';

/** 提案の中身をアイテム ID だけで表したもの（AI の応答を確かめた結果・再提案で AI に渡す直前の結果）。 */
export type SuggestionPlan = {
  outfits: { itemIds: number[]; reason: string }[];
  candidates: { category: Category; itemIds: number[] }[];
};

/**
 * 提案の結果を、アイテム ID だけの形にします。
 *
 * @param suggestion - 提案の結果
 * @returns アイテム ID だけの提案
 */
export function planOf(suggestion: Suggestion): SuggestionPlan {
  return {
    outfits: suggestion.outfits.map((outfit) => ({
      itemIds: outfit.items.map((item) => item.id),
      reason: outfit.reason,
    })),
    candidates: suggestion.candidates.map((group) => ({
      category: group.category,
      itemIds: group.items.map((item) => item.id),
    })),
  };
}

/**
 * アイテム ID だけの提案に、アイテムの名前・カテゴリー・代表画像を付けます。
 *
 * 一覧にないアイテムを含む案は除き、候補からは一覧にない・カテゴリーの違うアイテムを除きます（空になったカテゴリーも除きます）。
 *
 * @param plan - アイテム ID だけの提案
 * @param items - 使えるアイテム（ID → アイテム）
 * @returns 提案の結果
 */
export function toSuggestion(plan: SuggestionPlan, items: ReadonlyMap<number, SuggestedItem>): Suggestion {
  return {
    outfits: plan.outfits.flatMap((outfit) => {
      const found = outfit.itemIds.map((id) => items.get(id));
      return found.length > 0 && found.every((item) => item !== undefined)
        ? [{ items: found as SuggestedItem[], reason: outfit.reason }]
        : [];
    }),
    candidates: plan.candidates.flatMap((group) => {
      const found = group.itemIds.flatMap((id) => {
        const item = items.get(id);
        return item && item.category === group.category ? [item] : [];
      });
      return found.length > 0 ? [{ category: group.category, items: found }] : [];
    }),
  };
}
