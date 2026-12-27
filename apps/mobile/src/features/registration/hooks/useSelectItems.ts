/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';

import { useRegistration } from './useRegistration';

/**
 * 登録対象の選択画面のロジックです。
 *
 * @returns 画面の状態と操作
 */
export function useSelectItems() {
  const { detections, selectedIds, toggleSelected } = useRegistration();

  return {
    detections,
    isSelected: (id: string) => selectedIds.includes(id),
    toggle: toggleSelected,
    canProceed: selectedIds.length > 0,
    back: () => router.back(),
    proceed: () => router.push('/items/new/edit'),
  };
}
