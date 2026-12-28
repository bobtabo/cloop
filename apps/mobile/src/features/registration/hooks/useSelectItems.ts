/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { router } from 'expo-router';

import { MAX_REGISTER_ITEMS } from '../types';
import { useRegistration } from './useRegistration';

/**
 * 登録対象の選択の画面のロジックです。
 * 一度に登録できる件数までしか選べません。
 *
 * @returns 状態と操作
 */
export function useSelectItems() {
  const registration = useRegistration();
  const { detected, selected } = registration;

  return {
    items: detected.map((item, index) => ({
      index,
      name: item.name,
      category: Category.is(item.category) ? Category.label(item.category) : item.category,
      image: registration.imageOf(item),
      selected: selected.includes(index),
      // 上限まで選んだら、選んでいないものは選べない
      disabled: !selected.includes(index) && selected.length >= MAX_REGISTER_ITEMS,
    })),
    toggle: registration.toggleSelected,
    selectedCount: selected.length,
    /** 一度に登録できる件数を超えて検出したか（案内を出す） */
    overLimit: detected.length > MAX_REGISTER_ITEMS,
    canProceed: selected.length > 0,
    /** 前の画面に戻ります。 */
    back: () => router.back(),
    /** 選んだアイテムで入力欄を作り、確認・編集の画面に進みます。 */
    proceed: () => {
      registration.confirmSelection();
      router.push('/items/new/edit');
    },
  };
}
