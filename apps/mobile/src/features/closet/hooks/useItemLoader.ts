/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, networkError } from '@cloop/api';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

import type { ItemDetailState } from './useItemDetail';

/**
 * アイテムの詳細を読み込み、読み込みの状態を持ちます。
 * 読み込みが重なったら、最後に始めた読み込みの結果だけを使います。
 *
 * @param id - アイテム ID
 * @returns 読み込みの状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useItemLoader(id: number) {
  const api = useApi();
  const [state, setState] = useState<ItemDetailState>({ type: 'loading' });
  const generation = useRef({ current: 0 });

  /**
   * アイテムを読み込み、読み込みの状態を返します。
   *
   * @returns 読み込みの状態
   */
  const load = useCallback(async (): Promise<ItemDetailState> => {
    try {
      const response = await api.GET('/items/{id}', { params: { path: { id } } });
      return response.data ? { type: 'loaded', item: response.data } : { type: 'error', error: apiErrorOf(response) };
    } catch {
      return { type: 'error', error: networkError() };
    }
  }, [api, id]);

  /**
   * アイテムを読み込み直し、最後に始めた読み込みの結果だけを使います。
   */
  const refresh = useCallback(async () => {
    const current = ++generation.current.current;
    const next = await load();
    if (current === generation.current.current) setState(next);
  }, [load]);

  useEffect(() => {
    const loads = generation.current;
    void refresh();
    return () => {
      // 画面を離れたら、届いた結果を使わない
      loads.current++;
    };
  }, [refresh]);

  return {
    state,
    setState,
    refresh,
    /** 始まっている読み込みの結果を使わないようにします（古い値で上書きしないため）。 */
    discardLoading: () => {
      generation.current.current++;
    },
  };
}
