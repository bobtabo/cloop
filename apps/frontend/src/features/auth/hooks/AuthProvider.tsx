/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { createSession, type ApiClient, type TokenStore } from '@cloop/api';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { apiBaseUrl } from '@/shared/api/config';

/**
 * ログインの状態（#28）。
 * - restoring：ページを開いたときに、クッキーのログイン状態を確かめている
 * - authenticated：ログイン中（ログイン状態は HttpOnly のクッキーで持つ）
 * - unauthenticated：ログインしていない、またはログインが切れた
 * - unavailable：通信の失敗などで、ログインしているかを確かめられなかった（再試行できる）
 */
export type AuthStatus = 'restoring' | 'authenticated' | 'unauthenticated' | 'unavailable';

/** ログインが切れてログイン画面に戻したときの案内（#41）。 */
export const SESSION_EXPIRED_MESSAGE = 'もう一度ログインしてください';

export type AuthContextValue = {
  status: AuthStatus;
  /**
   * ログインが切れてログイン画面に戻したときの案内。
   * ログイン画面で出したら消す
   */
  notice: string | null;
  clearNotice: () => void;
  api: ApiClient;
  /** ログインの API（POST /auth/login）が成功したら呼び、ログイン中にする（ログイン状態はクッキーで受け取っている） */
  signIn: () => Promise<void>;
  /**
   * ログアウトする。
   * API の失敗にかかわらず、ログインしていない状態にする（#28）
   */
  signOut: () => Promise<void>;
  /** ログインの状態を確かめ直す（unavailable からの再試行） */
  restore: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProviderProps = {
  children: ReactNode;
  /** テスト用の差し替え */
  baseUrl?: string;
  fetch?: typeof globalThis.fetch;
  tokenStore?: TokenStore;
};

/**
 * API クライアントとログインの状態を持つコンポーネントです（#16・#28）。
 * - ログイン状態は HttpOnly のクッキーで持ちます（JavaScript からは読めません）
 * - ページを開いたら、クッキーのログイン状態を確かめて戻します
 * - API が 401 を返したら（ログアウト・退会・期限切れ）、ログインしていない状態にして案内を出します
 *
 * @param props - 中に表示する画面・接続先・fetch・トークンの保存先
 * @returns 描画する要素
 */
export function AuthProvider({ children, baseUrl = apiBaseUrl, fetch, tokenStore }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [notice, setNotice] = useState<string | null>(null);
  const [session] = useState(() => createSession({ baseUrl, platform: 'web', fetch, tokenStore }));

  // ログインが切れたら、ログインしていない状態にする、使っている途中で切れたときだけ案内を出す
  useEffect(
    () =>
      session.subscribe((event) => {
        if (event === 'expired') setNotice(SESSION_EXPIRED_MESSAGE);
        setStatus('unauthenticated');
      }),
    [session],
  );

  // 開いたときは、はじめから restoring のため、状態を変えずに確かめる
  useEffect(() => {
    void session.restore().then(setStatus);
  }, [session]);

  /** 保存したセッションから、ログインの状態を戻します。 */
  const restore = useCallback(async () => {
    setStatus('restoring');
    setStatus(await session.restore());
  }, [session]);

  /** ログインした状態にし、案内を消します。 */
  const signIn = useCallback(async () => {
    await session.signIn(null);
    setNotice(null);
    setStatus('authenticated');
  }, [session]);

  /** ログアウトした状態にします。 */
  const signOut = useCallback(async () => {
    await session.signOut();
    setStatus('unauthenticated');
  }, [session]);

  /** 案内を消します。 */
  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, notice, clearNotice, api: session.api, signIn, signOut, restore }),
    [status, notice, clearNotice, session, signIn, signOut, restore],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * ログインの状態と API クライアントを返します。
 * AuthProvider の中で使います。
 *
 * @returns ログインの状態と API クライアント
 * @throws Error AuthProvider の外で使ったとき
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth は AuthProvider の中で使う');
  return context;
}

/**
 * API クライアント（ログイン状態のクッキーを送る）を返します。
 *
 * @returns API クライアント
 */
export function useApi(): ApiClient {
  return useAuth().api;
}
