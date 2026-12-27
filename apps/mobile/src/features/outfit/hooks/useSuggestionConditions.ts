/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useState } from 'react';

import { wearScenes } from '@/features/history/types';
import { addDays, formatShortDate, today } from '@/features/history/types/date';
import { regions } from '@/features/mypage/types';

import type { SuggestionDay } from '../types';
import { useSuggestionFlow } from './useSuggestionFlow';

type ConditionDialog = 'area' | 'scene' | 'want' | 'avoid' | null;

/**
 * 提案条件の入力画面のロジックです。
 *
 * @returns 画面の状態と操作
 */
export function useSuggestionConditions() {
  const flow = useSuggestionFlow();
  const { conditions, closetItems } = flow;
  const [dialog, setDialog] = useState<ConditionDialog>(null);
  const toItems = (ids: string[]) => ids.flatMap((id) => closetItems.filter((item) => item.id === id));

  const dayOptions: { value: SuggestionDay; label: string }[] = [
    { value: 'today', label: `今日 ${formatShortDate(today())}` },
    { value: 'tomorrow', label: `明日 ${formatShortDate(addDays(today(), 1))}` },
  ];

  const toggle = (key: 'wantItemIds' | 'avoidItemIds', id: string) => {
    const current = conditions[key];
    flow.setCondition(key, current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };

  return {
    conditions,
    /** クローゼットにアイテムが無く、提案できない */
    closetEmpty: closetItems.length === 0,
    openRegistration: () => router.push('/items/new'),
    dayOptions,
    areas: regions,
    scenes: wearScenes,
    wantItems: toItems(conditions.wantItemIds),
    avoidItems: toItems(conditions.avoidItemIds),
    /** 選択ダイアログに出すアイテム（もう一方で指定済みのアイテムは除く） */
    pickableItems: (key: 'want' | 'avoid') =>
      closetItems.filter(
        (item) => !(key === 'want' ? conditions.avoidItemIds : conditions.wantItemIds).includes(item.id),
      ),
    setCondition: flow.setCondition,
    toggleWant: (id: string) => toggle('wantItemIds', id),
    toggleAvoid: (id: string) => toggle('avoidItemIds', id),
    dialog,
    openDialog: (next: Exclude<ConditionDialog, null>) => setDialog(next),
    closeDialog: () => setDialog(null),
    back: () => router.back(),
    submit: () => {
      flow.startSuggestion();
      // AI の提案中の画面を挟み、完了したら提案の画面へ進む
      router.push('/suggest/analyzing');
    },
  };
}
