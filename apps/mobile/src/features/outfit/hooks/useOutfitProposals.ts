import { router } from 'expo-router';
import { useState } from 'react';

import { useSuggestionFlow } from './useSuggestionFlow';

/** 全身コーディネートの提案画面のロジック。提案を切り替えて 1 つを選ぶ。 */
export function useOutfitProposals() {
  const flow = useSuggestionFlow();
  const [index, setIndex] = useState(0);
  const total = flow.proposals.length;
  const proposal = flow.proposals[Math.min(index, total - 1)];

  return {
    proposal,
    index,
    total,
    select: setIndex,
    prev: () => setIndex((current) => (current - 1 + total) % total),
    next: () => setIndex((current) => (current + 1) % total),
    back: () => router.back(),
    decide: () => {
      if (!proposal) return;
      flow.decide(proposal.items);
      router.push('/suggest/result');
    },
  };
}
