/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useState } from 'react';

import { wearFeelings, type Satisfaction, type WearFeeling } from '@/features/history/types';
import { useMockStore } from '@/mocks/MockStore';
import { useToast } from '@/shared/components';

import { useSuggestionFlow } from './useSuggestionFlow';

/**
 * 提案結果からの着用履歴の登録画面のロジックです（#2 §4・#3 §3）。
 *
 * 提案結果のアイテム・着用予定日・活動地域・着用シーンを引き継ぎ、評価（任意）を付けて登録します。
 *
 * @returns 画面の状態と操作
 */
export function useWearRecordForm() {
  const flow = useSuggestionFlow();
  const { addWearRecord } = useMockStore();
  const { showToast } = useToast();
  const [feeling, setFeeling] = useState<WearFeeling>();
  const [satisfaction, setSatisfaction] = useState<Satisfaction>();
  const [memo, setMemo] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return {
    items: flow.result?.items ?? [],
    date: flow.date,
    area: flow.conditions.area,
    scene: flow.conditions.scene,
    feelings: wearFeelings,
    feeling,
    /** 同じ評価をもう一度押すと解除する（評価は任意） */
    toggleFeeling: (value: WearFeeling) => setFeeling((current) => (current === value ? undefined : value)),
    satisfaction,
    toggleSatisfaction: (value: Satisfaction) => setSatisfaction((current) => (current === value ? undefined : value)),
    memo,
    setMemo,
    back: () => router.back(),
    submit: () => {
      if (submitted || !flow.result) return;
      setSubmitted(true);
      addWearRecord({
        date: flow.date,
        items: flow.result.items.map(({ id, name, category, image }) => ({ id, name, category, image })),
        area: flow.conditions.area,
        scene: flow.conditions.scene,
        // 本来は実際の観測値を記録する（#3 §2.1）。モックでは予報を記録する
        weather: flow.forecast,
        feeling,
        satisfaction,
        memo: memo.trim() || undefined,
      });
      showToast('着用履歴に登録しました');
      router.dismissTo('/home');
    },
  };
}
