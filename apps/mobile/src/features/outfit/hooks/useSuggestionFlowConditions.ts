/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { addDays, compareDates } from '@cloop/shared';
import { useEffect, useState } from 'react';

import type { useApi } from '@/features/auth';
import { useToday } from '@/shared/hooks/useToday';

import {
  MAX_PICKED_ITEMS,
  type PickedItem,
  type RegionCode,
  type SceneCode,
  type SuggestionDay,
  type SuggestionSet,
} from '../types';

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
 * 提案の条件（着用予定日・活動地域・シーン・着用したい／避けたいアイテム）と、前回の提案結果を持ちます。
 * 開いたときに、活動地域の既定値（利用設定）・前回の提案結果・クローゼットにアイテムがあるかを読み込みます。
 *
 * @param api - API のクライアント
 * @param isMounted - 画面を開いているか
 * @returns 条件の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionFlowConditions(api: ReturnType<typeof useApi>, isMounted: () => boolean) {
  const [day, setDay] = useState<SuggestionDay>('today');
  const [region, setRegion] = useState<RegionCode | null>(null);
  const [scene, setScene] = useState<SceneCode | null>(null);
  const [wanted, setWanted] = useState<PickedItem[]>([]);
  const [avoided, setAvoided] = useState<PickedItem[]>([]);
  const [previous, setPrevious] = useState<SuggestionSet | null>(null);
  // クローゼットにアイテムが無いか（読み込むまでは null）
  const [closetEmpty, setClosetEmpty] = useState<boolean | null>(null);

  useEffect(() => {
    void (async () => {
      // 片方を読み込めなくても、もう片方は使う
      const [settings, current, closet] = await Promise.allSettled([
        api.GET('/settings'),
        api.GET('/suggestions/current'),
        api.GET('/items', { params: { query: { limit: 1 } } }),
      ]);
      if (!isMounted()) return;
      // アイテムが無ければ提案できないため、登録を案内する（読み込めなければ、提案は送れるようにする）
      const page = closet.status === 'fulfilled' ? closet.value.data : undefined;
      if (page) setClosetEmpty(page.items.length === 0);
      const saved = settings.status === 'fulfilled' ? settings.value.data?.region : null;
      if (saved) setRegion((value) => value ?? (saved as RegionCode));
      const found = current.status === 'fulfilled' ? current.value.data : undefined;
      if (found) setPrevious((value) => value ?? found);
    })();
  }, [api, isMounted]);

  // 画面を開いたまま日付が変わっても、新しい日付で提案する
  const currentDay = useToday();
  // 前回の提案結果は、着用予定日が過ぎていなければ続きを見られる
  const continuable = previous !== null && compareDates(previous.condition.target_date, currentDay) >= 0;

  return {
    day,
    setDay,
    targetDate: day === 'today' ? currentDay : addDays(currentDay, 1),
    currentDay,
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
    /** 続きを見られる前回の提案結果 */
    previous: continuable ? previous : null,
    setPrevious,
    /** クローゼットにアイテムが無い（提案できない） */
    closetEmpty: closetEmpty === true,
  };
}
