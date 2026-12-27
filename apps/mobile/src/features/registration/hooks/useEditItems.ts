/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { itemCategories } from '@/features/closet';
import { useToast } from '@/shared/components';

import { itemColors, type ItemDraft } from '../types';
import { useRegistration } from './useRegistration';

type SelectDialog = 'category' | 'color' | null;

/**
 * アイテム情報の確認・編集画面のロジックです。選んだアイテムを 1 件ずつ表示します。
 *
 * @returns 画面の状態と操作
 */
export function useEditItems() {
  const registration = useRegistration();
  const { showToast } = useToast();
  const items = registration.selectedItems;
  const [index, setIndex] = useState(0);
  const [dialog, setDialog] = useState<SelectDialog>(null);
  // 画面が切り替わる前に続けてタップされても、二重に登録しない
  const submitted = useRef(false);

  const current = items[Math.min(index, items.length - 1)];
  const draft = current ? registration.drafts[current.id] : undefined;
  const isLast = index >= items.length - 1;
  /** アイテム名は必須 */
  const invalidIndex = items.findIndex((item) => !registration.drafts[item.id]?.name.trim());

  const setField = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => {
    if (current) registration.updateDraft(current.id, { [key]: value });
  };

  return {
    current,
    draft,
    position: { current: index + 1, total: items.length },
    categories: itemCategories,
    colors: itemColors,
    setField,
    dialog,
    openDialog: (next: Exclude<SelectDialog, null>) => setDialog(next),
    closeDialog: () => setDialog(null),
    /** 画像の変更はモックでは使えない */
    changeImage: () => showToast('モックでは画像を変更できません'),
    isFirst: index === 0,
    isLast,
    canProceed: Boolean(draft?.name.trim()),
    prev: () => setIndex((value) => Math.max(0, value - 1)),
    next: () => setIndex((value) => Math.min(items.length - 1, value + 1)),
    back: () => router.back(),
    submit: () => {
      if (submitted.current) return;
      if (invalidIndex >= 0) {
        setIndex(invalidIndex);
        showToast('アイテム名を入力してください');
        return;
      }
      submitted.current = true;
      registration.register();
      router.replace('/items/new/complete');
    },
  };
}
