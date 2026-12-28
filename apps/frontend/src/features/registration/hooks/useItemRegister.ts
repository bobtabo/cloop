/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import {
  apiErrorOf,
  createIdempotencyKey,
  describeApiError,
  type ErrorDescription,
  type FieldError,
  IDEMPOTENCY_KEY_HEADER,
  networkError,
} from '@cloop/api';
import { useRef, useState } from 'react';

import type { useApi } from '@/features/auth';
import type { ActiveRef } from '@/shared/hooks/useActive';
import {
  type ItemAttributes,
  type ItemForm,
  toItemAttributes,
  toItemForm,
  validateItemAttributes,
} from '@/features/closet';

import type { DetectedItem } from '../types';

/** 登録の結果を知らせる先 */
type RegisterEvents = {
  /** 登録できた */
  onRegistered: (count: number) => void;
  /** 一時領域の画像がなくなっていた（はじめからやり直す） */
  onImageGone: (message: string) => void;
};

/**
 * 登録の API の項目のエラー（`items[0].name` など）から、その登録対象のものを取り出します。
 *
 * @param errors - 項目のエラー
 * @param position - 登録対象の位置
 * @returns その登録対象の項目のエラー（field は項目名）
 */
function serverFieldErrors(errors: readonly FieldError[], position: number): FieldError[] {
  const prefix = `items[${position}].`;
  return errors
    .filter((error) => error.field.startsWith(prefix))
    .map((error) => ({ ...error, field: error.field.slice(prefix.length) }));
}

/**
 * 登録対象の情報の確認・編集と、一括登録を持ちます。
 * 登録は冪等キーを付けて送り、通信が切れて結果が分からないときは同じキーで送り直します。
 *
 * @param api - API のクライアント
 * @param active - 画面を開いているか
 * @param events - 登録の結果を知らせる先
 * @returns 入力の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useItemRegister(api: ReturnType<typeof useApi>, active: ActiveRef, events: RegisterEvents) {
  const [forms, setForms] = useState<ItemForm[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldError[][]>([]);
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<ErrorDescription | null>(null);
  const [registeredCount, setRegisteredCount] = useState(0);
  // 結果が分からないまま送り直すときに使う冪等キー
  const idempotencyKey = useRef<string | null>(null);
  // いまの入力欄を作ったときに選んでいたもの（戻って同じものを選んだら、入力欄を作り直さない）
  const formsFor = useRef<string | null>(null);

  /**
   * 選んだものの入力欄を用意します。
   * 選んだものが同じなら、確認・編集の画面から戻ってきても、直した内容を残します。
   *
   * @param detected - 検出したアイテム
   * @param selected - 選んだアイテムの位置
   */
  const prepare = (detected: readonly DetectedItem[], selected: readonly number[]) => {
    if (formsFor.current !== selected.join(',')) {
      setForms(selected.map((index) => toItemForm(detected[index]!)));
      setFieldErrors(selected.map(() => []));
      formsFor.current = selected.join(',');
    }
    setRegisterError(null);
    idempotencyKey.current = null;
  };

  /**
   * 選んだアイテムの入力を確かめて、登録します。
   * 結果が分からなかったときは、二重に登録しないよう、同じ冪等キーのまま送り直せるようにします。
   *
   * @param detected - 解析で見つかったアイテム
   * @param selected - 登録するアイテムの位置
   */
  const register = (detected: readonly DetectedItem[], selected: readonly number[]) => {
    const attributes = forms.map((form) => toItemAttributes(form));
    const errors = attributes.map((value) => validateItemAttributes(value));
    setFieldErrors(errors);
    setRegisterError(null);
    if (errors.some((list) => list.length > 0)) {
      setRegisterError({ message: '入力内容に誤りがあります。各項目を確認してください。', action: 'none' });
      return;
    }
    const items = attributes.map((value, position) => ({
      ...(value as ItemAttributes),
      image_keys: detected[selected[position]!]!.image_keys,
    }));
    const key = (idempotencyKey.current ??= createIdempotencyKey());
    setRegistering(true);
    void (async () => {
      try {
        const response = await api.POST('/items/store', {
          params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
          body: { items },
        });
        if (!active.current) return;
        if (!response.data) {
          const error = apiErrorOf(response);
          if (error.message === 'image_not_found') {
            idempotencyKey.current = null;
            events.onImageGone(describeApiError(error).message);
            return;
          }
          setFieldErrors(forms.map((_, position) => serverFieldErrors(error.errors, position)));
          setRegisterError(describeApiError(error));
          return;
        }
        // 登録できたら次は新しい登録として送り、失敗したとき（同じ操作を処理中の 409 を含む）は、
        // 同じ内容のまま送り直しても二重に登録しないよう、同じキーを使い続ける
        idempotencyKey.current = null;
        setRegisteredCount(response.data.data.length);
        events.onRegistered(response.data.data.length);
      } catch {
        // 結果が分からないため、同じキーのまま送り直せるようにする
        if (active.current) setRegisterError(describeApiError(networkError()));
      } finally {
        if (active.current) setRegistering(false);
      }
    })();
  };

  return {
    forms,
    /**
     * 1 件のアイテムの入力を変えます。
     *
     * @param index - アイテムの位置
     * @param form - 新しい入力
     */
    setForm: (index: number, form: ItemForm) => {
      setForms((current) => current.map((value, position) => (position === index ? form : value)));
      // 内容を変えたら、新しい登録として送る
      idempotencyKey.current = null;
    },
    fieldErrors,
    registering,
    registerError,
    registeredCount,
    prepare,
    register,
    /** 前の解析から作った入力欄を使わないようにします。 */
    forget: () => {
      formsFor.current = null;
    },
    /** 登録の入力・項目のエラー・登録の失敗と、入力を作った元の選択を消します。 */
    reset: () => {
      setForms([]);
      setFieldErrors([]);
      setRegisterError(null);
      formsFor.current = null;
    },
  };
}
