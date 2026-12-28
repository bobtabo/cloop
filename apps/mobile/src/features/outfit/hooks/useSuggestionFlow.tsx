/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, describeApiError, jobErrorMessages, networkError } from '@cloop/api';
import { compareDates } from '@cloop/shared';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import { waitForJob } from '@/shared/api/waitForJob';
import { useMounted } from '@/shared/hooks/useMounted';

import type { SuggestionSet } from '../types';
import { SUGGESTION_GONE, type SuggestState } from '../types/suggestion-flow';
import { useSuggestionFlowConditions } from './useSuggestionFlowConditions';
import { useSuggestionFlowRecord } from './useSuggestionFlowRecord';
import { useSuggestionFlowResult } from './useSuggestionFlowResult';

export { type ChangeResult, type RecordForm, SUGGESTION_GONE, type SuggestState } from '../types/suggestion-flow';

/**
 * コーディネート提案の流れの状態と操作を作ります（#2・#41）。
 * 条件・提案結果・着用履歴の登録は、それぞれのフックが持ち、ここでは提案の依頼とその状態をまとめます。
 * - 提案・再提案はジョブとして登録し、完了するまで状態を問い合わせます（#13）
 * - カテゴリー別の候補からの差し替えは、アプリの中だけで行います（提案結果は変えない）
 * - 着用履歴の登録は冪等キーを付けて送り、登録できるまでは同じキーで送り直します
 *
 * @returns 状態と操作
 */
function useSuggestionFlowState() {
  const api = useApi();
  const isMounted = useMounted();
  const [notice, setNotice] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<SuggestState>({ type: 'idle' });
  // 提案の実行ごとに増やし、やめた・やり直した提案の結果を使わない
  const run = useRef({ current: 0 });
  useEffect(() => {
    const runs = run.current;
    return () => {
      runs.current++;
    };
  }, []);

  // 前回の提案結果を変える処理は、画面に渡さない
  const { setPrevious, ...conditions } = useSuggestionFlowConditions(api, isMounted);
  const result = useSuggestionFlowResult(api, isMounted, {
    // 条件に戻ったときに開ける前回の提案結果も、いまの結果にする
    onShown: setPrevious,
    /** 提案結果がなくなっていたら、案内を出して、提案の前に戻ります。 */
    onGone: () => {
      setPrevious(null);
      setNotice(SUGGESTION_GONE);
      setSuggestion({ type: 'idle' });
    },
  });
  const recording = useSuggestionFlowRecord(api, isMounted);
  const { set, items } = result;
  // 着用日は今日以前に限るため、明日の提案は明日になってから記録する
  const canRecord =
    set !== null && compareDates(set.condition.target_date, conditions.currentDay) <= 0 && items.length > 0;

  /** 入力した条件で提案し、提案結果を待ちます（活動地域が未設定なら、何もしません）。 */
  const suggest = () => {
    const { region } = conditions;
    if (!region) return;
    const current = ++run.current.current;
    /**
     * 結果を使ってよいかを返します。
     *
     * @returns 画面を開いていて、いまの提案なら true
     */
    const isCurrent = () => isMounted() && current === run.current.current;
    setNotice(null);
    setSuggestion({ type: 'running', phase: 'send' });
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
        if (!isCurrent()) return;
        if (!accepted.data) {
          setSuggestion({ type: 'failed', error: describeApiError(apiErrorOf(accepted)) });
          return;
        }
        setSuggestion({ type: 'running', phase: 'suggest' });
        const outcome = await waitForJob(api, accepted.data.job_id, isCurrent, jobErrorMessages.suggestion_failed);
        if (!isCurrent()) return;
        if (!outcome.ok) {
          if (!outcome.cancelled) setSuggestion({ type: 'failed', error: outcome.error });
          return;
        }
        result.show(outcome.result as SuggestionSet);
        setSuggestion({ type: 'done' });
      } catch {
        if (isCurrent()) setSuggestion({ type: 'failed', error: describeApiError(networkError()) });
      }
    })();
  };

  /** 提案を待つのをやめ、前の提案の終わった状態を消します。 */
  const stopSuggest = () => {
    run.current.current++;
    setSuggestion({ type: 'idle' });
  };

  return {
    notice,
    ...conditions,
    /**
     * 前回の提案結果を出します。
     *
     * @returns 出したか
     */
    showPrevious: () => {
      if (!conditions.previous) return false;
      setNotice(null);
      result.show(conditions.previous);
      return true;
    },
    suggestion,
    suggest,
    /** 前の提案の終わった状態を消す（提案中の画面を開く前に呼び、前の結果に進まないようにする） */
    resetSuggestion: stopSuggest,
    /** 提案を待つのをやめる（画面を離れたとき） */
    cancelSuggest: stopSuggest,
    ...result,
    canRecord,
    /**
     * いまのコーディネートで、着用の記録を始めます。
     *
     * @returns 始めたか（記録できないときは false）
     */
    startRecord: () => {
      if (!set || !canRecord) return false;
      recording.start(set, items);
      return true;
    },
    record: recording.record,
    setRecord: recording.setRecord,
    recordErrors: recording.recordErrors,
    recording: recording.recording,
    recordError: recording.recordError,
    /**
     * いまのコーディネートを、着用履歴として記録します。
     *
     * @returns 記録できたか
     */
    submitRecord: async () => (set ? recording.submit(set, items) : false),
  };
}

/** 提案の流れの状態と操作。 */
export type SuggestionFlow = ReturnType<typeof useSuggestionFlowState>;

const SuggestionFlowContext = createContext<SuggestionFlow | null>(null);

/**
 * コーディネート提案フローの状態を持つコンポーネントです。
 * フロー内の画面で共有し、フローを抜けると破棄されます。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SuggestionFlowProvider({ children }: { children: ReactNode }) {
  const flow = useSuggestionFlowState();
  return <SuggestionFlowContext.Provider value={flow}>{children}</SuggestionFlowContext.Provider>;
}

/**
 * コーディネート提案フローの状態と操作を返します。
 * SuggestionFlowProvider の中で使います。
 *
 * @returns フローの状態と操作
 * @throws Error SuggestionFlowProvider の外で使ったとき
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionFlow(): SuggestionFlow {
  const flow = useContext(SuggestionFlowContext);
  if (!flow) throw new Error('useSuggestionFlow は SuggestionFlowProvider の中で使う');
  return flow;
}
