/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, networkError } from '@cloop/api';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { useAuth } from '@/features/auth';

import type { MyPageLoad } from './useMyPage';

/**
 * マイページに出すもの（ユーザー・利用設定・連携しているプロバイダー）を読み込みます。
 * 読み込みが重なったら、最後に始めた読み込みの結果だけを使います。
 *
 * @param api - API のクライアント
 * @returns 読み込みの状態と、読み込み直す処理
 * @author satoshi.nagashiba@gmail.com
 */
export function useMyPageLoad(api: ReturnType<typeof useAuth>['api']) {
  const [load, setLoad] = useState<MyPageLoad>({ type: 'loading' });
  const generation = useRef({ current: 0 });

  /**
   * ユーザー・利用設定・外部サービスの連携を読み込み直し、最後に始めた読み込みの結果だけを使います。
   */
  const reload = useCallback(async () => {
    const current = ++generation.current.current;
    let next: MyPageLoad;
    try {
      const [me, settings, providers] = await Promise.all([
        api.GET('/auth/me'),
        api.GET('/settings'),
        api.GET('/providers'),
      ]);
      if (!me.data) next = { type: 'error', error: apiErrorOf(me) };
      else if (!settings.data) next = { type: 'error', error: apiErrorOf(settings) };
      else if (!providers.data) next = { type: 'error', error: apiErrorOf(providers) };
      else next = { type: 'loaded', data: { me: me.data, settings: settings.data, providers: providers.data.data } };
    } catch {
      next = { type: 'error', error: networkError() };
    }
    if (current === generation.current.current) setLoad(next);
  }, [api]);

  useEffect(() => {
    const loads = generation.current;
    void reload();
    return () => {
      // 画面を離れたら、届いた結果を使わない
      loads.current++;
    };
  }, [reload]);

  return { load, reload };
}
