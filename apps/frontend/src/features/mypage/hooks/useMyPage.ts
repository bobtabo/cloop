/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, apiErrorOf, type components, networkError } from '@cloop/api';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';

export type AuthMe = components['schemas']['AuthMe'];
export type Settings = components['schemas']['Settings'];
export type SettingsUpdate = components['schemas']['SettingsUpdate'];
export type ProviderLink = components['schemas']['ProviderLink'];

/** マイページに出す内容。 */
export type MyPageData = {
  me: AuthMe;
  settings: Settings;
  providers: ProviderLink[];
};

/** マイページの読み込みの状態。 */
export type MyPageState =
  { type: 'loading' } | { type: 'error'; error: ApiError } | { type: 'loaded'; data: MyPageData };

/** マイページの状態と、読み込み直す操作。 */
export type MyPage = {
  state: MyPageState;
  reload: () => Promise<void>;
};

/**
 * マイページの内容（ログイン中のユーザー・利用設定・プロバイダーの連携状態）を読み込みます。
 *
 * @returns 状態と、読み込み直す操作
 */
export function useMyPage(): MyPage {
  const api = useApi();
  const [state, setState] = useState<MyPageState>({ type: 'loading' });
  // 読み込みが重なったら、最後に始めた読み込みの結果だけを使う
  const generation = useRef({ current: 0 });

  /**
   * ユーザー・利用設定・連携しているプロバイダーを読み込み、読み込みの状態を返します。
   *
   * @returns 読み込みの状態
   */
  const load = useCallback(async (): Promise<MyPageState> => {
    try {
      const [me, settings, providers] = await Promise.all([
        api.GET('/auth/me'),
        api.GET('/settings'),
        api.GET('/providers'),
      ]);
      if (!me.data) return { type: 'error', error: apiErrorOf(me) };
      if (!settings.data) return { type: 'error', error: apiErrorOf(settings) };
      if (!providers.data) return { type: 'error', error: apiErrorOf(providers) };
      return { type: 'loaded', data: { me: me.data, settings: settings.data, providers: providers.data.data } };
    } catch {
      return { type: 'error', error: networkError() };
    }
  }, [api]);

  // 読み込み直すあいだも、いまの内容を出したままにする
  /** マイページの内容を読み込み直し、最後に始めた読み込みの結果だけを使います。 */
  const reload = useCallback(async () => {
    const current = ++generation.current.current;
    const next = await load();
    if (current === generation.current.current) setState(next);
  }, [load]);

  useEffect(() => {
    const loads = generation.current;
    void reload();
    return () => {
      // 画面を離れたら、届いた結果を使わない
      loads.current++;
    };
  }, [reload]);

  return { state, reload };
}
