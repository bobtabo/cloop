import { router } from 'expo-router';

import { useMockProgress } from '@/shared/hooks/useMockProgress';

import { analysisSteps } from '../types';

/**
 * AI 画像解析中の画面のロジック。解析はモックで、段階ごとに一定時間待って完了にする。
 * 完了したら登録対象の選択画面へ進む（戻ったときに解析をやり直さないよう、履歴を置き換える）。
 */
export function useAnalysis() {
  const steps = useMockProgress(analysisSteps, '解析が完了しました', () => router.replace('/items/new/select'));

  return {
    steps,
    back: () => router.back(),
  };
}
