/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import { type EvaluationForm, toEvaluation, toWearInput, type WearForm, type WearRecord } from '../types';

/** 着用履歴の詳細の状態。 */
export type WearRecordState =
  | { type: 'loading' }
  | { type: 'notFound' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; record: WearRecord };

/** 処理中の操作。 */
export type WearRecordBusy = 'evaluation' | 'update' | 'delete' | null;

type Sent = { error?: unknown; response: Response };

/**
 * 着用履歴の詳細を読み込み、評価の登録・編集、着用情報の編集、削除を行います（#3・#41）。
 * 編集・評価・削除は、読み込んだときの version を付けて送ります（ほかの操作で変わっていたら 409）。
 *
 * @param id - 着用履歴の ID
 * @returns 状態と操作。
 * 操作は、失敗したときのエラー（成功なら null）を返す
 */
export function useWearRecord(id: number) {
  const api = useApi();
  const [state, setState] = useState<WearRecordState>({ type: 'loading' });
  const [busy, setBusy] = useState<WearRecordBusy>(null);
  const generation = useRef({ current: 0 });

  /** 着用履歴を読み込み直し、最後に始めた読み込みの結果だけを使います。 */
  const refresh = useCallback(async () => {
    const loads = ++generation.current.current;
    let next: WearRecordState;
    try {
      const response = await api.GET('/wear-records/{id}', { params: { path: { id } } });
      if (response.data) next = { type: 'loaded', record: response.data };
      else {
        const error = apiErrorOf(response);
        next = error.status === 404 ? { type: 'notFound' } : { type: 'error', error };
      }
    } catch {
      next = { type: 'error', error: networkError() };
    }
    if (loads === generation.current.current) setState(next);
  }, [api, id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const version = state.type === 'loaded' ? state.record.version : 0;

  /**
   * 操作を送り、成功したら読み込み直します（読み込み直すまで処理中のままにする）。
   *
   * @param kind - 操作の種類
   * @param send - 送る処理
   * @param reload - 成功したら読み込み直すか
   * @returns 失敗（成功したら null）
   */
  const run = async (kind: NonNullable<WearRecordBusy>, send: () => Promise<Sent>, reload = true) => {
    setBusy(kind);
    try {
      const sent = await send();
      if (sent.error !== undefined || !sent.response.ok) return apiErrorOf(sent);
      if (reload) await refresh();
      return null;
    } catch {
      return networkError();
    } finally {
      setBusy(null);
    }
  };

  return {
    state,
    busy,
    /** 読み込み中にして、着用履歴を読み込み直します。 */
    reload: () => {
      setState({ type: 'loading' });
      void refresh();
    },
    saveEvaluation: (form: EvaluationForm): Promise<ApiError | null> =>
      run('evaluation', () =>
        api.PUT('/wear-records/{id}/evaluation/update', {
          params: { path: { id } },
          body: { ...toEvaluation(form), version },
        }),
      ),
    update: (form: WearForm): Promise<ApiError | null> =>
      run('update', () =>
        api.PUT('/wear-records/{id}/update', {
          params: { path: { id } },
          body: { ...toWearInput(form), region: form.region!, version },
        }),
      ),
    remove: (): Promise<ApiError | null> =>
      run(
        'delete',
        () => api.DELETE('/wear-records/{id}/delete', { params: { path: { id } }, body: { version } }),
        false,
      ),
  };
}
