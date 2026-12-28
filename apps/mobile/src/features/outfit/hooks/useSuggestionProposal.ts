/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';

import { router } from 'expo-router';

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
    /** 前のコーディネートを出します。 */
    prev: () => flow.selectOutfit((index - 1 + total) % total),
    /** 次のコーディネートを出します。 */
    next: () => flow.selectOutfit((index + 1) % total),
    candidates: flow.set?.latest.candidates ?? [],
    /**
     * アイテムが、いまのコーディネートに入っているかを返します。
     *
     * @param itemId - アイテムの ID
     * @returns 入っていれば true
     */
    isInOutfit: (itemId: number) => flow.items.some((item) => item.id === itemId),
    /**
     * 候補のアイテムを、コーディネートに入れる・外すを切り替えます。
     *
     * @param item - アイテム
     */
    toggleCandidate: (item: SuggestedItem) => flow.toggleCandidate(item),
    working: flow.working,
    error: flow.resultError,
    /**
     * カテゴリーの候補を出し直します。
     *
     * @param category - カテゴリー
     */
    reshuffle: async (category: Category) => {
      if (handleChange(await flow.regenerate({ pattern: 'category', category }))) {
        showToast(`${Category.label(category)}の候補を出し直しました`);
      }
    },
    resetCustomization: flow.resetCustom,
    /** 前の画面に戻ります。 */
    back: () => router.back(),
    /** いまのコーディネートに決め、結果の画面に進みます（アイテムがなければ、何もしません）。 */
    decide: () => {
      if (flow.items.length === 0) return;
      router.push('/suggest/result');
    },
  };
}
