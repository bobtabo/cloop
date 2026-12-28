/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, describeApiError, type ErrorDescription, jobErrorMessages, networkError } from '@cloop/api';
import { compareDates } from '@cloop/shared';
import { useState } from 'react';

import { useApi } from '@/features/auth';
import { useActive } from '@/shared/hooks/useActive';
import { waitForJob } from '@/shared/lib/job';

import type { SuggestionSet } from '../types';
import { SUGGESTION_GONE, type SuggestionStep } from '../types/suggestion-flow';
import { useSuggestionConditions } from './useSuggestionConditions';
import { useSuggestionRecord } from './useSuggestionRecord';
import { useSuggestionResult } from './useSuggestionResult';

export { MAX_PICKED_ITEMS, type RecordForm, type SuggestionStep, type TargetDay } from '../types/suggestion-flow';

/** 提案の流れの状態と操作。 */
export type SuggestionFlow = ReturnType<typeof useSuggestion>;

/**
 * コーディネート提案・再提案と、提案結果からの着用履歴の登録の流れの状態を持ちます（#2・#41）。
 * 条件・提案結果・着用履歴の登録は、それぞれのフックが持ち、ここでは段階と提案の依頼をまとめます。
 * - 提案・再提案はジョブとして登録し、完了するまで状態を問い合わせます（#13）
 * - カテゴリー別の候補からの差し替えは、この画面の中だけで行います（提案結果は変えない）
 * - 着用履歴の登録は冪等キーを付けて送り、登録できるまでは同じキーで送り直します
 *
 * @returns 状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestion() {
  const api = useApi();
  const [step, setStep] = useState<SuggestionStep>('condition');
  const [notice, setNotice] = useState<string | null>(null);
  const [suggestError, setSuggestError] = useState<ErrorDescription | null>(null);
  const active = useActive();

  const conditions = useSuggestionConditions(api, active);
  const result = useSuggestionResult(api, active, {
    // 条件に戻ったときに開ける前回の提案結果も、いまの結果にする
    /**
     * 提案結果を出したら、前回の提案結果として覚え、結果の画面に進みます。
     *
     * @param set - 提案結果
     */
    onShown: (set) => {
      conditions.setPrevious(set);
      setStep('result');
    },
    /** 提案結果がなくなっていたら、案内を出して、条件の入力に戻ります。 */
    onGone: () => {
      conditions.setPrevious(null);
      setNotice(SUGGESTION_GONE);
      setStep('condition');
    },
  });
  const recording = useSuggestionRecord(api, active, () => setStep('recorded'));
  const { set, items } = result;
  // 着用日は今日以前に限るため、明日の提案は明日になってから記録する
  const canRecord =
    set !== null && compareDates(set.condition.target_date, conditions.currentDay) <= 0 && items.length > 0;

  /** 入力した条件で提案し、提案結果を待ちます（活動地域が未設定なら、何もしません）。 */
  const suggest = () => {
    const { region } = conditions;
    if (!region) return;
    setNotice(null);
    setSuggestError(null);
    setStep('suggesting');
    void (async () => {
      try {
        const accepted = await api.POST('/suggestions/store', {
          body: {
            target_date: conditions.targetDate,
            region,
            scene: conditions.scene,
            wanted_item_ids: conditions.wanted.map((item) => item.id),
            avoided_item_ids: conditions.avoided.map((item) => item.id),
          },
        });
        if (!active.current) return;
        if (!accepted.data) {
          setSuggestError(describeApiError(apiErrorOf(accepted)));
          return;
        }
        const outcome = await waitForJob(
          api,
          accepted.data.job_id,
          () => active.current,
          jobErrorMessages.suggestion_failed,
        );
        if (!outcome.ok) {
          if (!outcome.cancelled) setSuggestError(outcome.error);
          return;
        }
        result.show(outcome.result as SuggestionSet);
      } catch {
        if (active.current) setSuggestError(describeApiError(networkError()));
      }
    })();
  };

  return {
    ...conditions,
    step,
    notice,
    /**
     * 前回の提案結果を出します。
     *
     * @returns 出したか（前回の提案結果がなければ null）
     */
    showPrevious: () => conditions.previous && result.show(conditions.previous),
    suggest,
    suggestError,
    ...result,
    resultError: result.error,
    canRecord,
    /** いまのコーディネートを着用履歴として記録する画面に進みます（記録できないときは、何もしません）。 */
    startRecord: () => {
      if (!canRecord) return;
      recording.start(set, items);
      setStep('record');
    },
    record: recording.record,
    setRecord: recording.setRecord,
    recordErrors: recording.errors,
    recording: recording.recording,
    recordError: recording.error,
    /**
     * いまのコーディネートを、着用履歴として記録します。
     *
     * @returns 記録を始めたか（提案結果がなければ null）
     */
    submitRecord: () => set && recording.submit(set, items),
    goTo: setStep,
  };
}
