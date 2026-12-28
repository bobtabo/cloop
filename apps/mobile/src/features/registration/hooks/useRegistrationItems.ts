/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import {
  apiErrorOf,
  describeApiError,
  type ErrorDescription,
  type FieldError,
  IDEMPOTENCY_KEY_HEADER,
  networkError,
} from '@cloop/api';
import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';

import type { useApi } from '@/features/auth';
import {
  type ItemAttributes,
  type ItemDetail,
  type ItemForm,
  toItemAttributes,
  toItemForm,
  validateItemAttributes,
} from '@/features/closet';

import type { DetectedItem } from '../types';

/** 登録の結果。 */
export type RegisterResult = { ok: true } | { ok: false; errorIndex: number | null };

const INVALID_INPUT = '入力内容に誤りがあります。各項目を確認してください。';

/**
 * 最初にエラーのある登録対象の位置を返します。
 *
 * @param errors - 登録対象ごとの項目のエラー
 * @returns 位置（無ければ null）
 */
const firstErrorIndex = (errors: readonly (readonly FieldError[])[]): number | null => {
  const index = errors.findIndex((list) => list.length > 0);
  return index >= 0 ? index : null;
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
 * 登録対象の確認・編集の入力と、一括登録を持ちます。
 * 登録は冪等キーを付けて送り、通信が切れて結果が分からないときは同じキーで送り直します。
 *
 * @param api - API のクライアント
 * @param isMounted - 登録の流れを開いているか
 * @returns 入力の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useRegistrationItems(api: ReturnType<typeof useApi>, isMounted: () => boolean) {
  const [forms, setForms] = useState<ItemForm[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldError[][]>([]);
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<ErrorDescription | null>(null);
  const [registered, setRegistered] = useState<ItemDetail[]>([]);
  // 結果が分からないまま送り直すときに使う冪等キー
  const idempotencyKey = useRef<string | null>(null);
  // いまの入力欄を作ったときに選んでいたもの（戻って同じものを選んだら、入力欄を作り直さない）
  const formsFor = useRef<string | null>(null);

  /**
   * 入力を確かめて、一括登録します。
   * 一時領域の画像の期限が切れていたら、gone に案内を入れて返します（はじめから選び直すため）。
   *
   * @param detected - 検出したアイテム
   * @param selected - 選んだ位置
   * @returns 登録の結果
   */
  const register = async (
    detected: DetectedItem[],
    selected: number[],
  ): Promise<RegisterResult | { ok: false; errorIndex: null; gone: string }> => {
    const attributes = forms.map((form) => toItemAttributes(form));
    const errors = attributes.map((value) => validateItemAttributes(value));
    setFieldErrors(errors);
    setRegisterError(null);
    if (errors.some((list) => list.length > 0)) {
      setRegisterError({ message: INVALID_INPUT, action: 'none' });
      return { ok: false, errorIndex: firstErrorIndex(errors) };
    }
    const items = attributes.map((value, position) => ({
      ...(value as ItemAttributes),
      image_keys: detected[selected[position]!]!.image_keys,
    }));
    const key = (idempotencyKey.current ??= randomUUID());
    setRegistering(true);
    try {
      const response = await api.POST('/items/store', {
        params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
        body: { items },
      });
      if (!isMounted()) return { ok: false, errorIndex: null };
      if (!response.data) {
        const error = apiErrorOf(response);
        // 一時領域の画像の期限が切れたら、はじめから選び直す
        if (error.message === 'image_not_found') {
          return { ok: false, errorIndex: null, gone: describeApiError(error).message };
        }
        const serverErrors = forms.map((_, position) => serverFieldErrors(error.errors, position));
        setFieldErrors(serverErrors);
        setRegisterError(describeApiError(error));
        return { ok: false, errorIndex: firstErrorIndex(serverErrors) };
      }
      // 登録できたら次は新しい登録として送り、失敗したとき（同じ操作を処理中の 409 を含む）は、
      // 同じ内容のまま送り直しても二重に登録しないよう、同じキーを使い続ける
      idempotencyKey.current = null;
      setRegistered(response.data.data);
      return { ok: true };
    } catch {
      // 結果が分からないため、同じキーのまま送り直せるようにする
      if (isMounted()) setRegisterError(describeApiError(networkError()));
      return { ok: false, errorIndex: null };
    } finally {
      if (isMounted()) setRegistering(false);
    }
  };

  return {
    forms,
    fieldErrors,
    registering,
    registerError,
    registered,
    register,
    /**
     * 選んだもので、確認・編集の入力欄を作ります。
     * 選んだものが同じなら、直した内容と、結果が分からない登録の冪等キーを残します。
     *
     * @param detected - 検出したアイテム
     * @param selected - 選んだ位置
     */
    prepare: (detected: DetectedItem[], selected: number[]) => {
      if (formsFor.current !== selected.join(',')) {
        setForms(selected.map((index) => toItemForm(detected[index]!)));
        setFieldErrors(selected.map(() => []));
        formsFor.current = selected.join(',');
        idempotencyKey.current = null;
      }
      setRegisterError(null);
    },
    /**
     * 1 件のアイテムの項目を変え、その項目のエラーと登録の失敗を消します。
     *
     * @param index - アイテムの位置
     * @param key - 項目
     * @param next - 新しい値
     */
    setField: (index: number, key: keyof ItemForm, next: string) => {
      setForms((current) => current.map((form, position) => (position === index ? { ...form, [key]: next } : form)));
      // 直した項目のエラーは消す
      setFieldErrors((current) =>
        current.map((list, position) => (position === index ? list.filter((error) => error.field !== key) : list)),
      );
      // 内容を変えたら新しい登録として送り、前の登録のエラーも消す
      idempotencyKey.current = null;
      setRegisterError(null);
    },
    /** 入力欄と登録のエラーを消します（解析し直したとき・はじめからやり直すとき）。 */
    clear: () => {
      setForms([]);
      setFieldErrors([]);
      setRegisterError(null);
      formsFor.current = null;
      idempotencyKey.current = null;
    },
    /** 登録したアイテムの一覧を消します。 */
    clearRegistered: () => setRegistered([]),
  };
}
