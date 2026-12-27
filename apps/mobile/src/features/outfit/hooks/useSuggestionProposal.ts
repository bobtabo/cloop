/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { router } from 'expo-router';

import type { ItemCategory } from '@/features/closet/types';
import { useToast } from '@/shared/components';

import { useSuggestionFlow } from './useSuggestionFlow';

/**
 * コーディネート提案の画面のロジックです。全身コーディネートの提案を切り替え、カテゴリーごとの候補からアイテムを入れ替えて組み合わせを決めます。
 *
 * @returns 画面の状態と操作
 */
export function useSuggestionProposal() {
  const flow = useSuggestionFlow();
  const { showToast } = useToast();
  const total = flow.proposals.length;
  const index = Math.min(flow.proposalIndex, total - 1);
  const proposal = flow.proposals[index];
  /** 提案から入れ替えたか（入れ替えた場合は、提案のポイントは参考として表示する） */
  const customized = Object.keys(flow.overrides).length > 0;

  return {
    /** 条件に合うアイテムが無く、組み合わせを作れない（避けたいアイテムを指定しすぎた等） */
    unavailable: flow.proposals.every((item) => item.items.length === 0),
    outfit: flow.outfit,
    points: proposal?.points ?? [],
    customized,
    index,
    total,
    select: flow.selectProposal,
    prev: () => flow.selectProposal((index - 1 + total) % total),
    next: () => flow.selectProposal((index + 1) % total),
    candidates: flow.candidates,
    isInOutfit: (itemId: string) => flow.outfit.some((item) => item.id === itemId),
    toggleCandidate: flow.toggleCandidate,
    reshuffle: (category: ItemCategory) => {
      flow.reshuffleCandidates(category);
      showToast(`${Category.label(category)}の候補を出し直しました`);
    },
    resetCustomization: () => flow.selectProposal(index),
    back: () => router.back(),
    decide: () => {
      if (flow.outfit.length === 0) return;
      flow.decide();
      router.push('/suggest/result');
    },
  };
}
