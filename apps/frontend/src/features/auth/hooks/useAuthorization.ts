/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { Provider } from '@cloop/shared';
import { useCallback, useEffect, useState } from 'react';

import { type AuthorizationPurpose, beginAuthorization } from '../lib/authorization';
import { navigateTo } from '../lib/navigation';

/** 認可画面を開く操作。 */
export type AuthorizationState = {
  /** 認可画面へ移っている途中のプロバイダー（ボタンを押せなくするため）。 */
  pending: Provider | null;
  /** 認可画面を開きます。 */
  authorize: (provider: Provider) => void;
};

/**
 * ソーシャルログインの認可画面を開く操作を作ります（#25、Web アプリは画面の遷移で開きます）。
 *
 * @param purpose - 目的（ログイン・プロバイダーの追加・退会の再認証）
 * @param returnTo - キャンセル・失敗のときに戻る画面
 * @returns 認可画面を開く操作
 */
export function useAuthorization(purpose: AuthorizationPurpose, returnTo: string): AuthorizationState {
  const [pending, setPending] = useState<Provider | null>(null);
  // 認可画面から「戻る」で、移る前の画面がそのまま戻ったとき（bfcache）は、もう一度選べるようにする
  useEffect(() => {
    /**
     * 戻るボタンなどでページを表示し直したときに、認可の途中の状態を消します。
     *
     * @param event - ページの表示のイベント
     */
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(null);
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  const authorize = useCallback(
    (provider: Provider) => {
      setPending(provider);
      void beginAuthorization(provider, purpose, returnTo).then(navigateTo, () => setPending(null));
    },
    [purpose, returnTo],
  );
  return { pending, authorize };
}
