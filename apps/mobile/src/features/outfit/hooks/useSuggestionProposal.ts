/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { router } from 'expo-router';

import type { ItemCategory } from '@/features/closet/types';
import { useToast } from '@/shared/components';

import type { SuggestedItem } from '../types';
import { type ChangeResult, useSuggestionFlow } from './useSuggestionFlow';

/**
 * 提案結果がなくなっていたら、条件の入力に戻ります（案内は条件の画面に出す）。
 *
 * @param result - 再提案・元に戻すの結果
 * @returns 続けられるか
 * @author satoshi.nagashiba@gmail.com
 */
export function handleChange(result: ChangeResult): boolean {
  if (result === 'gone') router.dismissTo('/suggest');
  return result === 'ok';
}

/**
 * コーディネート提案の画面のロジックです。
 * 全身コーディネートの案を切り替え、カテゴリーごとの候補からアイテムを入れ替えて組み合わせを決めます。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionProposal() {
  const flow = useSuggestionFlow();
  const { showToast } = useToast();
  const total = flow.outfits.length;
  const index = Math.min(flow.outfitIndex, Math.max(total - 1, 0));

  return {
    /** 提案結果を持っていない（フローの途中から開いた） */
    missing: flow.set === null,
    /** 条件に合うコーディネートが無い（避けたいアイテムを指定しすぎた等） */
    unavailable: flow.set !== null && total === 0,
    items: flow.items,
    reason: flow.outfit?.reason ?? null,
    customized: flow.customized,
    index,
    total,
    select: flow.selectOutfit,
    prev: () => flow.selectOutfit((index - 1 + total) % total),
    next: () => flow.selectOutfit((index + 1) % total),
    candidates: flow.set?.latest.candidates ?? [],
    isInOutfit: (itemId: number) => flow.items.some((item) => item.id === itemId),
    toggleCandidate: (item: SuggestedItem) => flow.toggleCandidate(item),
    working: flow.working,
    error: flow.resultError,
    reshuffle: async (category: ItemCategory) => {
      if (handleChange(await flow.regenerate({ pattern: 'category', category }))) {
        showToast(`${Category.label(category)}の候補を出し直しました`);
      }
    },
    resetCustomization: flow.resetCustom,
    back: () => router.back(),
    decide: () => {
      if (flow.items.length === 0) return;
      router.push('/suggest/result');
    },
  };
}
