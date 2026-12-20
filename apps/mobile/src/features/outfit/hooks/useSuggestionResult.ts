import { router } from 'expo-router';
import { useState } from 'react';

import { itemCategories } from '@/features/closet/types';
import { useToast } from '@/shared/components';

import { useSuggestionFlow } from './useSuggestionFlow';

type ReproposalDialog = 'change' | 'keep' | null;

/** 提案結果・再提案の画面のロジック（#2 §3）。 */
export function useSuggestionResult() {
  const flow = useSuggestionFlow();
  const { showToast } = useToast();
  const [dialog, setDialog] = useState<ReproposalDialog>(null);
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const candidatesMode = flow.conditions.method === 'candidates';

  return {
    result: flow.result,
    candidatesMode,
    /** アイテム候補の提案では、全体の再提案は候補リストの出し直しにする（#2 §3.1） */
    reproposeAllLabel: candidatesMode ? '候補を出し直す' : 'コーディネート全体を変更',
    reproposeAll: () => {
      if (candidatesMode) {
        itemCategories.forEach((category) => flow.reshuffleCandidates(category));
        router.back();
        showToast('候補を出し直しました');
        return;
      }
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
