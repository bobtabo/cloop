/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';

import { useMockProgress } from '@/shared/hooks/useMockProgress';

import { analysisSteps } from '../types';

/**
 * AI 画像解析中の画面のロジックです。解析はモックで、段階ごとに一定時間待って完了にします。
 *
 * 完了したら登録対象の選択画面へ進みます（戻ったときに解析をやり直さないよう、履歴を置き換えます）。
 *
 * @returns 進み具合
 */
export function useAnalysis() {
  const steps = useMockProgress(analysisSteps, '解析が完了しました', () => router.replace('/items/new/select'));

  return {
    steps,
    back: () => router.back(),
  };
}
