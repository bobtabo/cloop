/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';

import { useMockProgress } from '@/shared/hooks/useMockProgress';

import { suggestionSteps } from '../types';

/**
 * コーディネート提案中の画面のロジックです。提案はモックで、段階ごとに一定時間待って完了にします。
 *
 * 完了したら提案の画面へ進みます（戻ったときに提案をやり直さないよう、履歴を置き換えます）。
 *
 * @returns 進み具合
 */
export function useSuggestionProgress() {
  const steps = useMockProgress(suggestionSteps, 'コーディネートの提案が完了しました', () =>
    router.replace('/suggest/proposal'),
  );

  return {
    steps,
    back: () => router.back(),
  };
}
