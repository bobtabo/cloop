/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { fieldErrorMessageOf } from '@cloop/api';
import { router } from 'expo-router';

import { useToast } from '@/shared/components';

import { useSuggestionFlow } from './useSuggestionFlow';

/**
 * 提案結果からの着用履歴の登録画面のロジックです（#2 §4・#3 §3）。
 * 提案結果のアイテム・着用予定日・活動地域・着用シーンを引き継ぎ、評価（任意）を付けて登録します。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearRecordForm() {
  const flow = useSuggestionFlow();
  const { showToast } = useToast();
  const { record, set } = flow;
  const memoError = flow.recordErrors.find((error) => error.field === 'memo');

  return {
    /** 登録できる提案結果がない（フローの途中から開いた・明日の提案） */
    missing: set === null || !flow.canRecord,
    items: flow.items,
    date: set?.condition.target_date ?? flow.targetDate,
    area: set ? (set.condition.region ?? set.weather.region) : null,
    scene: set?.condition.scene ?? null,
    /** 評価の入力 */
    evaluation: record,
    setEvaluation: flow.setRecord,
    memoError: memoError ? fieldErrorMessageOf(memoError.code) : null,
    recording: flow.recording,
    error: flow.recordError,
    /** 前の画面に戻ります。 */
    back: () => router.back(),
    /** 着用履歴を記録し、ホームへ戻ります。 */
    submit: async () => {
      if (await flow.submitRecord()) {
        showToast('着用履歴に登録しました');
        router.dismissTo('/home');
      }
    },
  };
}
