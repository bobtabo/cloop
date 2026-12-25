'use client';

import { createSession, type ApiClient, type TokenStore } from '@cloop/api';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { apiBaseUrl } from '@/shared/api/config';

/**
 * ログインの状態（#28）。
 * - restoring：ページを開いたときに、クッキーのリフレッシュトークンで JWT を取り直している
 * - authenticated：ログイン中（JWT をメモリに持っている）
 * - unauthenticated：ログインしていない、またはログインが切れた
 * - unavailable：通信の失敗などで、ログインしているかを確かめられなかった（再試行できる）
 */
export type AuthStatus = 'restoring' | 'authenticated' | 'unauthenticated' | 'unavailable';

/** ログインが切れてログイン画面に戻したときの案内（#41）。 */
export const SESSION_EXPIRED_MESSAGE = 'もう一度ログインしてください';

export type AuthContextValue = {
  status: AuthStatus;
  /** ログインが切れてログイン画面に戻したときの案内。ログイン画面で出したら消す */
  notice: string | null;
  clearNotice: () => void;
  api: ApiClient;
  /** ログインの API（POST /auth/login）が返した JWT を持ち、ログイン中にする */
  signIn: (accessToken: string) => Promise<void>;
  /** ログアウトする。API の失敗にかかわらず、この端末の JWT は捨てる（#28） */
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
 * API クライアントとログインの状態を持つ（#16・#28）。
 * - JWT はメモリだけに持ち、リフレッシュトークンは HttpOnly のクッキーで持つ（Web アプリ）
 * - ページを開いたら、クッキーで JWT を取り直してログインの状態を戻す
 * - API が 401 を返し、取り直しも拒否されたら、ログインしていない状態にして案内を出す
 */
export function AuthProvider({ children, baseUrl = apiBaseUrl, fetch, tokenStore }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [notice, setNotice] = useState<string | null>(null);
  const [session] = useState(() => createSession({ baseUrl, platform: 'web', fetch, tokenStore }));

  // ログインが切れたら、ログインしていない状態にする。使っている途中で切れたときだけ案内を出す
  useEffect(
    () =>
      session.subscribe((event) => {
        if (event === 'expired') setNotice(SESSION_EXPIRED_MESSAGE);
        setStatus('unauthenticated');
      }),
    [session],
  );

  // 開いたときは、はじめから restoring のため、状態を変えずに取り直す
  useEffect(() => {
    void session.refresh().then(setStatus);
  }, [session]);

  const restore = useCallback(async () => {
    setStatus('restoring');
    setStatus(await session.refresh());
  }, [session]);

  const signIn = useCallback(
    async (accessToken: string) => {
      await session.signIn({ accessToken, refreshToken: null });
      setNotice(null);
      setStatus('authenticated');
    },
    [session],
  );

  const signOut = useCallback(async () => {
    await session.signOut();
    setStatus('unauthenticated');
  }, [session]);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, notice, clearNotice, api: session.api, signIn, signOut, restore }),
    [status, notice, clearNotice, session, signIn, signOut, restore],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** ログインの状態と API クライアント。AuthProvider の中で使う。 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth は AuthProvider の中で使う');
  return context;
}

/** API クライアント（JWT の付与と取り直しを含む）。 */
export function useApi(): ApiClient {
  return useAuth().api;
}
