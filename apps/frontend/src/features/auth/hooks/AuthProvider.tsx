'use client';

import { createApiClient, createMemoryTokenStore, type ApiClient, type TokenStore } from '@cloop/api';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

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
  // 開いたときの取り直し・ログアウトの最中は、ログインしていないのが当然のため案内を出さない
  const quiet = useRef(0);
  const rejected = useRef(false);

  const [{ api, store }] = useState(() => {
    const store = tokenStore ?? createMemoryTokenStore();
    const api = createApiClient({
      baseUrl,
      platform: 'web',
      tokenStore: store,
      fetch,
      onUnauthenticated: () => {
        rejected.current = true;
        if (quiet.current === 0) setNotice(SESSION_EXPIRED_MESSAGE);
        setStatus('unauthenticated');
      },
    });
    return { api, store };
  });

  const restore = useCallback(async () => {
    quiet.current++;
    rejected.current = false;
    setStatus('restoring');
    try {
      const refreshed = await api.refresh();
      if (refreshed) setStatus('authenticated');
      // 拒否されたときは onUnauthenticated が unauthenticated にしている。それ以外は一時的な失敗
      else if (!rejected.current) setStatus('unavailable');
    } finally {
      quiet.current--;
    }
  }, [api]);

  useEffect(() => {
    void restore();
  }, [restore]);

  const signIn = useCallback(
    async (accessToken: string) => {
      await store.save({ accessToken, refreshToken: null });
      setNotice(null);
      setStatus('authenticated');
    },
    [store],
  );

  const signOut = useCallback(async () => {
    quiet.current++;
    try {
      // 失敗しても端末のトークンは捨てる。クッキーのリフレッシュトークンは期限で使えなくなる（#28）
      await api.POST('/auth/logout', {}).catch(() => undefined);
    } finally {
      await store.clear();
      quiet.current--;
      setStatus('unauthenticated');
    }
  }, [api, store]);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, notice, clearNotice, api, signIn, signOut, restore }),
    [status, notice, clearNotice, api, signIn, signOut, restore],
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
