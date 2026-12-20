import { router } from 'expo-router';

import { useToast } from '@/shared/components';

import { useSuggestionFlow } from './useSuggestionFlow';

/** アイテム候補の提案画面のロジック。カテゴリごとに 1 つずつ選んで組み合わせを決める。 */
export function useItemCandidates() {
  const flow = useSuggestionFlow();
  const { showToast } = useToast();
  const selected = flow.candidates.flatMap((group) =>
    group.items.filter((item) => flow.selectedCandidates[group.category] === item.id),
  );

  return {
    groups: flow.candidates,
    isSelected: (category: string, itemId: string) =>
      flow.selectedCandidates[category as keyof typeof flow.selectedCandidates] === itemId,
    toggle: flow.toggleCandidate,
    reshuffle: (category: Parameters<typeof flow.reshuffleCandidates>[0]) => {
      flow.reshuffleCandidates(category);
      showToast(`${category}の候補を出し直しました`);
    },
    selectedCount: selected.length,
    back: () => router.back(),
    decide: () => {
      if (selected.length === 0) return;
      flow.decide(selected);
      router.push('/suggest/result');
    },
  };
}
