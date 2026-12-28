/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, networkError } from '@cloop/api';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import { isRecordId, type WearRecord } from '../types';
import type { WearRecordState } from './useWearRecord';

/**
 * 着用履歴を読み込み、読み込みの状態を持ちます。
 * 読み込みが重なったら、最後に始めた読み込みの結果だけを使います。
 * 着用情報を編集して戻ったときにも、読み込み直します。
 *
 * @param id - 着用履歴の ID
 * @returns 読み込みの状態と、読み込み直す処理（読み込めた着用履歴を返す）
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearRecordLoader(id: number) {
  const api = useApi();
  const [state, setState] = useState<WearRecordState>(isRecordId(id) ? { type: 'loading' } : { type: 'notFound' });
  const generation = useRef({ current: 0 });

  /**
   * 着用履歴を読み込み直し、最後に始めた読み込みの結果だけを使います。
   *
   * @returns 読み込んだ着用履歴（読み込めなかった・新しい読み込みが始まったときは null）
   */
  const refresh = useCallback(async (): Promise<WearRecord | null> => {
    // 不正な ID（壊れたリンク等）は問い合わせずに、見つからないとして出す
    if (!isRecordId(id)) return null;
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
    if (loads !== generation.current.current) return null;
    setState(next);
    return next.type === 'loaded' ? next.record : null;
  }, [api, id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // 着用情報を編集して戻ったときに、読み込み直す（はじめは上の effect が読み込む）
  const focused = useRef(false);
  const refreshQuietly = useRef(refresh);
  useEffect(() => {
    refreshQuietly.current = refresh;
  }, [refresh]);
  useFocusEffect(
    useCallback(() => {
      if (focused.current) void refreshQuietly.current();
      focused.current = true;
    }, []),
  );

  return {
    state,
    refresh,
    /** 読み込み中にして、着用履歴を読み込み直します。 */
    reload: () => {
      setState({ type: 'loading' });
      void refresh();
    },
  };
}
