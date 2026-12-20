import { router } from 'expo-router';

import { useMockProgress } from '@/shared/hooks/useMockProgress';

import { suggestionSteps } from '../types';
import { useSuggestionFlow } from './useSuggestionFlow';

/**
 * コーディネート提案中の画面のロジック。提案はモックで、段階ごとに一定時間待って完了にする。
 * 完了したら提案方式に応じた画面へ進む（戻ったときに提案をやり直さないよう、履歴を置き換える）。
 */
export function useSuggestionProgress() {
  const { conditions } = useSuggestionFlow();
  const steps = useMockProgress(suggestionSteps, 'コーディネートの提案が完了しました', () =>
    router.replace(conditions.method === 'candidates' ? '/suggest/candidates' : '/suggest/proposals'),
  );

  return {
    steps,
    back: () => router.back(),
  };
}
