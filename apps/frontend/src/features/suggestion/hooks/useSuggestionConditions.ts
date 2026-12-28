/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { addDays, compareDates, today } from '@cloop/shared';
import { useEffect, useState } from 'react';

import type { useApi } from '@/features/auth';
import type { ActiveRef } from '@/shared/hooks/useActive';
import type { RegionCode } from '@/features/weather';
import { useToday } from '@/shared/hooks/useToday';

import type { PickedItem, SceneCode, SuggestionSet } from '../types';
import { MAX_PICKED_ITEMS, type TargetDay } from '../types/suggestion-flow';

/**
 * 選んだアイテムの一覧で、アイテムを選ぶ・外すを切り替えます。
 * 上限まで選んでいたら、それ以上は足しません。
 *
 * @param list - 選んだアイテムの一覧
 * @param item - 切り替えるアイテム
 * @returns 切り替えた後の一覧
 */
const toggle = (list: PickedItem[], item: PickedItem) =>
  list.some((value) => value.id === item.id)
    ? list.filter((value) => value.id !== item.id)
    : list.length >= MAX_PICKED_ITEMS
      ? list
      : [...list, item];

/**
 * 提案の条件（着用予定日・活動地域・シーン・着用したい／避けたいアイテム）と、続きを見られる前回の提案結果を持ちます。
 * 開いたときに、活動地域の既定値（利用設定）と前回の提案結果を読み込みます。
 *
 * @param api - API のクライアント
 * @param active - 画面を開いているか
 * @returns 条件の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionConditions(api: ReturnType<typeof useApi>, active: ActiveRef) {
  const [day, setDay] = useState<TargetDay>('today');
  const [region, setRegion] = useState<RegionCode | null>(null);
  const [scene, setScene] = useState<SceneCode | null>(null);
  const [wanted, setWanted] = useState<PickedItem[]>([]);
  const [avoided, setAvoided] = useState<PickedItem[]>([]);
  const [previous, setPrevious] = useState<SuggestionSet | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        // 片方を読み込めなくても、もう片方は使う
        const [settings, current] = await Promise.allSettled([api.GET('/settings'), api.GET('/suggestions/current')]);
        if (!active.current) return;
        const region = settings.status === 'fulfilled' ? settings.value.data?.region : null;
        if (region) setRegion((value) => value ?? (region as RegionCode));
        const set = current.status === 'fulfilled' ? current.value.data : undefined;
        if (set && compareDates(set.condition.target_date, today()) >= 0) setPrevious((value) => value ?? set);
      } catch {
        // 読み込めなくても、条件を入力して提案できる
      }
    })();
  }, [api, active]);

  // 画面を開いたまま日付が変わっても、新しい日付で提案する
  const currentDay = useToday();

  return {
    day,
    setDay,
    currentDay,
    targetDate: day === 'today' ? currentDay : addDays(currentDay, 1),
    region,
    setRegion,
    scene,
    setScene,
    wanted,
    /**
     * 使いたいアイテムを、選ぶ・外すを切り替えます。
     *
     * @param item - アイテム
     */
    toggleWanted: (item: PickedItem) => setWanted((list) => toggle(list, item)),
    avoided,
    /**
     * 避けたいアイテムを、選ぶ・外すを切り替えます。
     *
     * @param item - アイテム
     */
    toggleAvoided: (item: PickedItem) => setAvoided((list) => toggle(list, item)),
    previous,
    setPrevious,
  };
}
