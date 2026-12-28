/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { Region } from '@cloop/shared';

import {
  apiErrorOf,
  createIdempotencyKey,
  describeApiError,
  type ErrorDescription,
  type FieldError,
  IDEMPOTENCY_KEY_HEADER,
  networkError,
  validateSchema,
} from '@cloop/api';
import { useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import { useToday } from '@/shared/hooks/useToday';

import { EMPTY_EVALUATION, type EvaluationForm, toEvaluation, toWearInput, type WearForm } from '../types';
import { validateWearForm } from '../types/validate';

/**
 * 着用履歴タブからの着用履歴の登録の状態を持ちます（#3・#41）。
 * 活動地域の既定値は利用設定のものです。
 * 登録は冪等キーを付けて送り、登録できるまで、同じ内容なら同じキーで送り直します（二重に登録しないため）。
 *
 * @param onRegistered - 登録できたときの処理（登録した着用履歴の ID を受け取る）
 * @returns 状態と操作
 */
export function useNewWearRecord(onRegistered: (id: number) => void) {
  const api = useApi();
  const today = useToday();
  const [form, setFormState] = useState<WearForm>({ wornOn: today, region: null, scene: null, items: [] });
  const [evaluation, setEvaluationState] = useState<EvaluationForm>(EMPTY_EVALUATION);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const [busy, setBusy] = useState(false);
  const idempotencyKey = useRef<string | null>(null);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    void (async () => {
      try {
        const settings = await api.GET('/settings');
        const region = settings.data?.region;
        if (active.current && region)
          setFormState((value) => (value.region ? value : { ...value, region: region as Region }));
      } catch {
        // 読み込めなくても、活動地域を選んで登録できる
      }
    })();
    return () => {
      active.current = false;
    };
  }, [api]);

  // 内容を変えたら、新しい登録として送る
  /**
   * 着用情報の入力を変え、新しい登録として送るようにします。
   *
   * @param next - 新しい入力
   */
  const setForm = (next: WearForm) => {
    setFormState(next);
    idempotencyKey.current = null;
  };
  /**
   * 評価の入力を変え、新しい登録として送るようにします。
   *
   * @param next - 新しい入力
   */
  const setEvaluation = (next: EvaluationForm) => {
    setEvaluationState(next);
    idempotencyKey.current = null;
  };

  /** 入力を確かめて、着用履歴を登録します。 */
  const submit = () => {
    const body = { ...toWearInput(form), ...toEvaluation(evaluation) };
    const checked = validateSchema('WearEvaluation', toEvaluation(evaluation));
    const all = [...validateWearForm(form, today), ...(checked.ok ? [] : checked.errors)];
    setFieldErrors(all);
    setError(null);
    if (all.length > 0) {
      setError({ message: '入力内容に誤りがあります。各項目を確認してください。', action: 'none' });
      return;
    }
    const key = (idempotencyKey.current ??= createIdempotencyKey());
    setBusy(true);
    void (async () => {
      try {
        const response = await api.POST('/wear-records/store', {
          params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
          body: { ...body, region: form.region! },
        });
        if (!active.current) return;
        if (!response.data) {
          const failure = apiErrorOf(response);
          setFieldErrors(failure.errors);
          setError(describeApiError(failure));
          return;
        }
        idempotencyKey.current = null;
        onRegistered(response.data.id);
      } catch {
        // 結果が分からないため、同じキーのまま送り直せるようにする
        if (active.current) setError(describeApiError(networkError()));
      } finally {
        if (active.current) setBusy(false);
      }
    })();
  };

  return { today, form, setForm, evaluation, setEvaluation, fieldErrors, error, busy, submit };
}
