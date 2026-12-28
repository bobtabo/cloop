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
  validateSchema,
} from '@cloop/api';
import { useRef, useState } from 'react';

import type { useApi } from '@/features/auth';
import type { ActiveRef } from '@/shared/hooks/useActive';
import { toEvaluation } from '@/features/history';

import type { SuggestedItem, SuggestionSet } from '../types';
import { EMPTY_RECORD, type RecordForm } from '../types/suggestion-flow';

/**
 * 提案結果から、着用履歴に登録する着用の内容（評価を除く）を作ります。
 *
 * @param set - 提案結果
 * @param items - 着用するアイテム（差し替えたあとのもの）
 * @returns 着用日・活動地域・シーン・アイテムの ID
 */
const wearOf = (set: SuggestionSet, items: readonly SuggestedItem[]) => ({
  worn_on: set.condition.target_date,
  region: set.condition.region ?? set.weather.region,
  scene: set.condition.scene ?? null,
  item_ids: items.map((item) => item.id),
});

/**
 * 提案結果からの着用履歴の登録（評価の入力と送信）を持ちます。
 * 登録は冪等キーを付けて送り、登録できるまでは同じキーで送り直します。
 *
 * @param api - API のクライアント
 * @param active - 画面を開いているか
 * @param onRecorded - 登録できたときの処理
 * @returns 登録の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionRecord(api: ReturnType<typeof useApi>, active: ActiveRef, onRecorded: () => void) {
  const [record, setRecordState] = useState<RecordForm>(EMPTY_RECORD);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<ErrorDescription | null>(null);
  // 結果が分からないまま送り直すときに使う冪等キー
  const idempotencyKey = useRef<string | null>(null);
  // いまの評価の入力欄を作ったときの服装（もう一度開いたときに、入力と冪等キーを残すか決める）
  const recordFor = useRef<string | null>(null);

  /**
   * 評価の入力を始めます。
   * 登録する内容（着用日・活動地域・シーン・アイテム）が同じままもう一度開いたときは、
   * 入力した評価と、結果の分からない登録の冪等キーを残します（二重に登録しないため）。
   *
   * @param set - 提案結果
   * @param items - 着用するアイテム
   */
  const start = (set: SuggestionSet, items: readonly SuggestedItem[]) => {
    const outfitKey = JSON.stringify(wearOf(set, items));
    if (recordFor.current === outfitKey) return;
    setRecordState(EMPTY_RECORD);
    setErrors([]);
    setError(null);
    idempotencyKey.current = null;
    recordFor.current = outfitKey;
  };

  /**
   * 提案したコーディネートを、着用履歴として記録します。
   *
   * @param set - 提案結果
   * @param items - 着用したアイテム
   */
  const submit = (set: SuggestionSet, items: readonly SuggestedItem[]) => {
    const body = { ...wearOf(set, items), ...toEvaluation(record) };
    const checked = validateSchema('WearRecordCreate', body);
    setErrors(checked.ok ? [] : checked.errors);
    setError(null);
    if (!checked.ok) return;
    const key = (idempotencyKey.current ??= createIdempotencyKey());
    setRecording(true);
    void (async () => {
      try {
        const response = await api.POST('/wear-records/store', {
          params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
          body,
        });
        if (!active.current) return;
        if (!response.data) {
          const failure = apiErrorOf(response);
          setErrors(failure.errors);
          setError(describeApiError(failure));
          return;
        }
        // 登録できたら次は新しい登録として送り、失敗したときは二重に登録しないよう同じキーで送り直す
        idempotencyKey.current = null;
        recordFor.current = null;
        onRecorded();
      } catch {
        if (active.current) setError(describeApiError(networkError()));
      } finally {
        if (active.current) setRecording(false);
      }
    })();
  };

  return {
    record,
    /**
     * 着用の記録の入力を変えます。
     *
     * @param next - 新しい入力
     */
    setRecord: (next: RecordForm) => {
      setRecordState(next);
      // 内容を変えたら、新しい登録として送る
      idempotencyKey.current = null;
    },
    errors,
    recording,
    error,
    start,
    submit,
  };
}
