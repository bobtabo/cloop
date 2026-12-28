/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useState } from 'react';

import { useToast } from '@/shared/components';

import { useSuggestionFlow } from './useSuggestionFlow';
import { handleChange } from './useSuggestionProposal';

type ReproposalDialog = 'change_items' | 'keep_items' | null;

/**
 * 提案結果・再提案の画面のロジックです（#2 §3）。
 * 再提案すると、提案の画面の案も新しい提案になります。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionResult() {
  const flow = useSuggestionFlow();
  const { showToast } = useToast();
  const [dialog, setDialog] = useState<ReproposalDialog>(null);
  const [targetIds, setTargetIds] = useState<number[]>([]);

  return {
    /** 提案結果を持っていない（フローの途中から開いた） */
    missing: flow.set === null || flow.items.length === 0,
    items: flow.items,
    /** 再提案で変える・残すアイテムの候補（AI が提案したアイテム） */
    outfitItems: flow.outfit?.items ?? [],
    reason: flow.outfit?.reason ?? '',
    customized: flow.customized,
    changed: flow.changed,
    working: flow.working,
    error: flow.resultError,
    reproposeAll: async () => {
      if (handleChange(await flow.regenerate({ pattern: 'all' }))) showToast('コーディネートを再提案しました');
    },
    revert: async () => {
      if (handleChange(await flow.revert())) showToast('元の提案に戻しました');
    },
    dialog,
    openDialog: (next: Exclude<ReproposalDialog, null>) => {
      setTargetIds([]);
      setDialog(next);
    },
    closeDialog: () => setDialog(null),
    isTarget: (id: number) => targetIds.includes(id),
    toggleTarget: (id: number) =>
      setTargetIds((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id])),
    canSubmitDialog: targetIds.length > 0,
    submitDialog: async () => {
      if (!dialog || targetIds.length === 0) return;
      const pattern = dialog;
      setDialog(null);
      const result = await flow.regenerate({ pattern, outfit_index: flow.outfitIndex, item_ids: targetIds });
      if (handleChange(result)) {
        showToast(
          pattern === 'change_items' ? '指定したアイテムを変更しました' : '指定したアイテムを残して再提案しました',
        );
      }
    },
    canRecord: flow.canRecord,
    back: () => router.back(),
    record: () => {
      if (flow.startRecord()) router.push('/suggest/record');
    },
  };
}
