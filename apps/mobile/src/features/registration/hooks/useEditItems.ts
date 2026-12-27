/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useState } from 'react';

import { type ItemForm, itemFieldErrorOf, OTHER_FIELDS } from '@/features/closet';

import { useRegistration } from './useRegistration';

/**
 * 情報の確認・編集の画面のロジックです。選んだアイテムを 1 件ずつ確かめ、まとめて登録します。
 *
 * @returns 状態と操作
 */
export function useEditItems() {
  const registration = useRegistration();
  const { forms, fieldErrors } = registration;
  const [index, setIndex] = useState(0);
  // その他の項目を開いているアイテム（値があれば、はじめから開く）
  const [opened, setOpened] = useState<Record<number, boolean>>({});

  const position = Math.min(index, Math.max(0, forms.length - 1));
  const form = forms[position];
  const errors = fieldErrors[position] ?? [];
  const item = registration.detected[registration.selected[position] ?? -1];
  const othersOpen =
    opened[position] ??
    (form ? OTHER_FIELDS.some((field) => form[field] !== '') || errors.some((error) => isOther(error.field)) : false);

  return {
    form,
    image: item ? registration.imageOf(item) : undefined,
    position: { current: position + 1, total: forms.length },
    setField: (key: keyof ItemForm, value: string) => registration.setField(position, key, value),
    errorOf: (key: keyof ItemForm) => itemFieldErrorOf(errors, key),
    othersOpen,
    toggleOthers: () => setOpened((current) => ({ ...current, [position]: !othersOpen })),
    isFirst: position === 0,
    isLast: position >= forms.length - 1,
    /** アイテム名は必須 */
    canProceed: Boolean(form?.name.trim()),
    registering: registration.registering,
    registerError: registration.registerError,
    prev: () => setIndex(Math.max(0, position - 1)),
    next: () => setIndex(Math.min(forms.length - 1, position + 1)),
    back: () => router.back(),
    submit: async () => {
      if (registration.registering) return;
      const result = await registration.register();
      if (result.ok) {
        router.replace('/items/new/complete');
        return;
      }
      // エラーのあるアイテムに移る
      if (result.errorIndex !== null) setIndex(result.errorIndex);
    },
  };
}

/**
 * その他の項目かを判定します（エラーがあれば、たたんでいても開く）。
 *
 * @param field - 項目
 * @returns その他の項目なら true
 */
const isOther = (field: string) => (OTHER_FIELDS as readonly string[]).includes(field);
