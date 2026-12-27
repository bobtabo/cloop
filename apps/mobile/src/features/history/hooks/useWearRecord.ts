/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';

import { useMockStore } from '@/mocks/MockStore';

/**
 * 着用履歴詳細のロジックです。
 *
 * @param id - 着用履歴 ID
 * @returns 画面の状態と操作
 */
export function useWearRecord(id: string) {
  const { wearHistory, items } = useMockStore();
  const record = wearHistory.find((value) => value.id === id);

  return {
    record,
    /** クローゼットに残っているアイテムだけ、アイテム詳細を開ける */
    canOpenItem: (itemId: string) => items.some((item) => item.id === itemId),
    openItem: (itemId: string) => router.push({ pathname: '/items/[id]', params: { id: itemId } }),
    back: () => router.back(),
  };
}
