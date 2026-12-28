/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { type ItemForm, itemFieldErrorOf, OTHER_FIELDS } from '@/features/closet';

import { useRegistration } from './useRegistration';

/**
 * 情報の確認・編集の画面のロジックです。
 * 選んだアイテムを 1 件ずつ確かめ、まとめて登録します。
 *
 * @returns 状態と操作
 */
export function useEditItems() {
  const registration = useRegistration();
  const { forms, fieldErrors } = registration;
  const [index, setIndex] = useState(0);
  // その他の項目を開いているアイテム（値があれば、はじめから開く）
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  // 続けて押されても、登録は一度だけ送る（状態の更新を待たずに止める）
  const submitting = useRef(false);

  const position = Math.min(index, Math.max(0, forms.length - 1));
  const form = forms[position];
  const errors = fieldErrors[position] ?? [];
  const item = registration.detected[registration.selected[position] ?? -1];
  // その他の項目のエラーは、たたんでいても見えるように開く
  const othersOpen =
    errors.some((error) => isOther(error.field)) ||
    (opened[position] ?? (form ? OTHER_FIELDS.some((field) => form[field] !== '') : false));

  return {
    form,
    image: item ? registration.imageOf(item) : undefined,
    position: { current: position + 1, total: forms.length },
    /**
     * 表示しているアイテムの項目を変えます。
     *
     * @param key - 項目
     * @param value - 新しい値
     */
    setField: (key: keyof ItemForm, value: string) => registration.setField(position, key, value),
    /**
     * 表示しているアイテムの項目のエラーの文言を返します。
     *
     * @param key - 項目
     * @returns エラーの文言（なければ null）
     */
    errorOf: (key: keyof ItemForm) => itemFieldErrorOf(errors, key),
    othersOpen,
    /** その他の項目を開く・閉じるを切り替えます。 */
    toggleOthers: () => setOpened((current) => ({ ...current, [position]: !othersOpen })),
    isFirst: position === 0,
    isLast: position >= forms.length - 1,
    /** アイテム名は必須 */
    canProceed: Boolean(form?.name.trim()),
    registering: registration.registering,
    registerError: registration.registerError,
    /** 前のアイテムを表示します。 */
    prev: () => setIndex(Math.max(0, position - 1)),
    /** 次のアイテムを表示します。 */
    next: () => setIndex(Math.min(forms.length - 1, position + 1)),
    /** 前の画面に戻ります。 */
    back: () => router.back(),
    /** アイテムを登録し、登録できたら完了の画面に進みます（送っているあいだは、何もしません）。 */
    submit: async () => {
      if (submitting.current) return;
      submitting.current = true;
      try {
        const result = await registration.register();
        if (result.ok) {
          router.replace('/items/new/complete');
          return;
        }
        // エラーのあるアイテムに移る
        if (result.errorIndex !== null) setIndex(result.errorIndex);
      } finally {
        submitting.current = false;
      }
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
