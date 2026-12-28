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
  validateSchema,
} from '@cloop/api';
import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';

import type { useApi } from '@/features/auth';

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
 * @param isMounted - 画面を開いているか
 * @returns 登録の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionFlowRecord(api: ReturnType<typeof useApi>, isMounted: () => boolean) {
  const [record, setRecordState] = useState<RecordForm>(EMPTY_RECORD);
  const [recordErrors, setRecordErrors] = useState<FieldError[]>([]);
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState<ErrorDescription | null>(null);
  // 結果が分からないまま送り直すときに使う冪等キー
  const idempotencyKey = useRef<string | null>(null);
  // いまの評価の入力欄を作ったときの服装（もう一度開いたときに、入力と冪等キーを残すか決める）
  const recordFor = useRef<string | null>(null);

  /**
   * 着用履歴の登録を始めます。
   * 登録する服装が前と同じなら、入力した評価と冪等キーを残します。
   *
   * @param set - 提案結果
   * @param items - 着用するアイテム
   */
  const start = (set: SuggestionSet, items: readonly SuggestedItem[]) => {
    const outfitKey = JSON.stringify(wearOf(set, items));
    if (recordFor.current !== outfitKey) {
      setRecordState(EMPTY_RECORD);
      setRecordErrors([]);
      idempotencyKey.current = null;
      recordFor.current = outfitKey;
    }
    setRecordError(null);
  };

  /**
   * 着用の記録の入力を変え、直した項目のエラーを消します。
   * 送っているあいだは変えません。
   *
   * @param next - 新しい入力
   */
  const setRecord = (next: RecordForm) => {
    // 送っているあいだは変えない（結果の分からない登録を、同じキーで送り直せるようにする）
    if (recording) return;
    // 直した項目のエラーは消す
    setRecordErrors((errors) =>
      errors.filter((error) => {
        const field = error.field as keyof RecordForm;
        return !(field in next) || next[field] === record[field];
      }),
    );
    setRecordState(next);
    // 内容を変えたら、新しい登録として送る
    idempotencyKey.current = null;
    setRecordError(null);
  };

  /**
   * 提案したコーディネートを、着用履歴として記録します。
   *
   * @param set - 提案結果
   * @param items - 着用したアイテム
   * @returns 記録できたか
   */
  const submit = async (set: SuggestionSet, items: readonly SuggestedItem[]): Promise<boolean> => {
    if (recording) return false;
    const body = {
      ...wearOf(set, items),
      feeling: record.feeling,
      satisfaction: record.satisfaction,
      memo: record.memo.trim() || null,
    };
    const checked = validateSchema('WearRecordCreate', body);
    setRecordErrors(checked.ok ? [] : checked.errors);
    setRecordError(null);
    if (!checked.ok) return false;
    const key = (idempotencyKey.current ??= randomUUID());
    setRecording(true);
    try {
      const response = await api.POST('/wear-records/store', {
        params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
        body,
      });
      if (!isMounted()) return false;
      if (!response.data) {
        const error = apiErrorOf(response);
        setRecordErrors(error.errors);
        setRecordError(describeApiError(error));
        return false;
      }
      // 登録できたら次は新しい登録として送り、失敗したときは二重に登録しないよう同じキーで送り直す
      idempotencyKey.current = null;
      recordFor.current = null;
      return true;
    } catch {
      if (isMounted()) setRecordError(describeApiError(networkError()));
      return false;
    } finally {
      if (isMounted()) setRecording(false);
    }
  };

  return { record, setRecord, recordErrors, recording, recordError, start, submit };
}
