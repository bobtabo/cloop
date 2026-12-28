/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, describeApiError, type ErrorDescription, jobErrorMessages, networkError } from '@cloop/api';
import { useEffect, useRef, useState } from 'react';

import type { useApi } from '@/features/auth';
import { waitForJob } from '@/shared/api/waitForJob';

import { type Uploaded, uploadPhotos } from '../lib/uploadPhotos';
import type { AnalysisPhase, DetectedItem, RegistrationPhoto } from '../types';

/** 解析の状態。 */
export type AnalysisState =
  | { type: 'idle' }
  | { type: 'running'; phase: AnalysisPhase }
  | { type: 'failed'; error: ErrorDescription }
  /** 何も検出できなかった */
  | { type: 'empty' }
  | { type: 'done' };

/**
 * 画像のアップロードと AI 画像解析（ジョブ）の状態を持ちます。
 * 送った画像が変わっていなければ、解析し直すときに送り直しません。
 *
 * @param api - API のクライアント
 * @param isMounted - 登録の流れを開いているか
 * @param onDetected - 解析できたときの処理（検出したアイテム）
 * @returns 解析の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useRegistrationAnalysis(
  api: ReturnType<typeof useApi>,
  isMounted: () => boolean,
  onDetected: (items: DetectedItem[]) => void,
) {
  const [uploaded, setUploaded] = useState<Uploaded | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisState>({ type: 'idle' });
  // 解析を始めるたびに増やし、やめた・始め直した解析の結果は使わない
  const run = useRef({ current: 0 });
  useEffect(() => {
    const runs = run.current;
    return () => {
      runs.current++;
    };
  }, []);

  /**
   * 写真を送り、写っているアイテムを解析します。
   * 送った画像がなくなっていたときは、次は送り直します。
   *
   * @param photos - 写真
   */
  const analyze = (photos: readonly RegistrationPhoto[]) => {
    const current = ++run.current.current;
    /**
     * 結果を使ってよいかを返します。
     *
     * @returns 画面を開いていて、いまの解析なら true
     */
    const isCurrent = () => isMounted() && current === run.current.current;
    setAnalysis({ type: 'running', phase: uploaded ? 'analyze' : 'prepare' });
    void (async () => {
      try {
        let sent = uploaded;
        if (!sent) {
          const result = await uploadPhotos(api, photos, () => {
            if (current === run.current.current) setAnalysis({ type: 'running', phase: 'upload' });
          });
          if (!isCurrent()) return;
          if (!result.ok) return setAnalysis({ type: 'failed', error: result.error });
          sent = result.uploaded;
          setUploaded(sent);
        }
        setAnalysis({ type: 'running', phase: 'analyze' });
        const accepted = await api.POST('/item-analyses/store', { body: { image_keys: sent.keys } });
        if (!isCurrent()) return;
        if (!accepted.data) {
          const error = apiErrorOf(accepted);
          // 一時領域の画像がない（有効期限切れなど）ときは、次は送り直す
          if (error.message === 'image_not_found') setUploaded(null);
          return setAnalysis({ type: 'failed', error: describeApiError(error) });
        }
        const outcome = await waitForJob(api, accepted.data.job_id, isCurrent, jobErrorMessages.analysis_failed);
        if (!isCurrent() || (!outcome.ok && outcome.cancelled)) return;
        if (!outcome.ok) {
          // ジョブの失敗は理由が分からない（一時領域の画像の期限切れを含む）ため、次は送り直す
          setUploaded(null);
          return setAnalysis({ type: 'failed', error: outcome.error });
        }
        const items = (outcome.result as { detected_items?: DetectedItem[] } | undefined)?.detected_items ?? [];
        onDetected(items);
        setAnalysis({ type: items.length === 0 ? 'empty' : 'done' });
      } catch {
        if (isCurrent()) setAnalysis({ type: 'failed', error: describeApiError(networkError()) });
      }
    })();
  };

  return {
    uploaded,
    analysis,
    analyze,
    /** 解析を待つのをやめます（送り終えていれば、次に解析するときは送り直しません）。 */
    cancel: () => {
      run.current.current++;
      setAnalysis({ type: 'idle' });
    },
    /** 画像が変わったときに、解析の結果と送った画像を使わないようにします。 */
    reset: () => {
      run.current.current++;
      setUploaded(null);
      setAnalysis({ type: 'idle' });
    },
  };
}
