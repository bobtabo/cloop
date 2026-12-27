/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useState } from 'react';

import { useToast } from '@/shared/components';

import { useSuggestionFlow } from './useSuggestionFlow';

type ReproposalDialog = 'change' | 'keep' | null;

/**
 * 提案結果・再提案の画面のロジックです（#2 §3）。
 *
 * @returns 画面の状態と操作
 */
export function useSuggestionResult() {
  const flow = useSuggestionFlow();
  const { showToast } = useToast();
  const [dialog, setDialog] = useState<ReproposalDialog>(null);
  const [targetIds, setTargetIds] = useState<string[]>([]);

  return {
    result: flow.result,
    reproposeAll: () => {
      flow.repropose('all');
      showToast('コーディネートを再提案しました');
    },
    dialog,
    openDialog: (next: Exclude<ReproposalDialog, null>) => {
      setTargetIds([]);
      setDialog(next);
    },
    closeDialog: () => setDialog(null),
    isTarget: (id: string) => targetIds.includes(id),
    toggleTarget: (id: string) =>
      setTargetIds((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id])),
    canSubmitDialog: targetIds.length > 0,
    submitDialog: () => {
      if (!dialog || targetIds.length === 0) return;
      flow.repropose(dialog, targetIds);
      setDialog(null);
      showToast(dialog === 'change' ? '指定したアイテムを変更しました' : '指定したアイテムを維持して再提案しました');
    },
    back: () => router.back(),
    record: () => router.push('/suggest/record'),
  };
}
