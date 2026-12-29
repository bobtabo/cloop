/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useCallback, useEffect, useState } from 'react';

import { beginAuthorization, GOOGLE_CLIENT_ID } from '../lib/authorization';

/** Google のログインの状態と操作。 */
export type GoogleLoginState = {
  /** 認可画面へ移っている途中なら true */
  pending: boolean;
  /** Google のクライアント ID が無く、ログインできなければ true */
  unavailable: boolean;
  /** Google の認可画面へ移ります。 */
  login: () => void;
};

/**
 * Google のログインを始める状態と操作を持ちます。
 *
 * @returns Google のログインの状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useGoogleLogin(): GoogleLoginState {
  const [pending, setPending] = useState(false);
  // 認可画面から「戻る」で、移る前の画面がそのまま戻ったとき（bfcache）は、もう一度押せるようにする
  useEffect(() => {
    /**
     * 戻ってきた画面を、押せる状態にします。
     *
     * @param event - 画面を表示したときのイベント
     */
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false);
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  const login = useCallback(() => {
    setPending(true);
    void beginAuthorization().then(
      (url) => window.location.assign(url),
      () => setPending(false),
    );
  }, []);
  return { pending, unavailable: GOOGLE_CLIENT_ID === '', login };
}
