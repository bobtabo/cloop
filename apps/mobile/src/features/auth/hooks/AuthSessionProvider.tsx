import { createSession, type ApiClient, type Session, type Tokens, type TokenStore } from '@cloop/api';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { apiBaseUrl, createApiFetch } from '@/shared/api/config';

import { createSecureTokenStore } from '../api/secureTokenStore';

/**
 * ログインの状態（#28）。
 * - restoring：起動したときに、保存したリフレッシュトークンで JWT を取り直している
 * - authenticated：ログイン中
 * - unauthenticated：ログインしていない、またはログインが切れた
 * - unavailable：通信の失敗などで、ログインしているかを確かめられなかった（再試行できる）
 */
export type AuthStatus = 'restoring' | 'authenticated' | 'unauthenticated' | 'unavailable';

/** ログインが切れてログイン画面に戻したときの案内（#41）。 */
export const SESSION_EXPIRED_MESSAGE = 'もう一度ログインしてください';

export type AuthContextValue = {
  status: AuthStatus;
  /** 使っている途中でログインが切れたときの案内。出したら clearNotice で消す */
  notice: string | null;
  clearNotice: () => void;
  api: ApiClient;
  /** ログインの API（POST /auth/login）が返したトークンを保存し、ログイン中にする */
  signIn: (tokens: Tokens) => Promise<void>;
  /** ログアウトする。API の失敗にかかわらず、端末のトークンは消す（#28） */
  signOut: () => Promise<void>;
  /** ログインの状態を確かめ直す（unavailable からの再試行） */
  restore: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthSessionProviderProps = {
  children: ReactNode;
  /** テスト用の差し替え */
  baseUrl?: string;
  fetch?: typeof globalThis.fetch;
  tokenStore?: TokenStore;
};

/**
 * API クライアントとログインの状態を持つ（#17・#28）。
 * JWT とリフレッシュトークンは端末の安全な保存領域に持ち、起動したら取り直してログインの状態を戻す。
 */
export function AuthSessionProvider({ children, baseUrl = apiBaseUrl, fetch, tokenStore }: AuthSessionProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [notice, setNotice] = useState<string | null>(null);
  const [session] = useState(() =>
    createSession({
      baseUrl,
      platform: 'native',
      fetch: fetch ?? createApiFetch(baseUrl),
      tokenStore: tokenStore ?? createSecureTokenStore(),
    }),
  );

  // ログインが切れたら、ログインしていない状態にする。使っている途中で切れたときだけ案内を出す
  useEffect(
    () =>
      session.subscribe((event) => {
        if (event === 'expired') setNotice(SESSION_EXPIRED_MESSAGE);
        setStatus('unauthenticated');
      }),
    [session],
  );

  // 起動したときは、はじめから restoring のため、状態を変えずに取り直す
  useEffect(() => {
    void refreshOrUnavailable(session).then(setStatus);
  }, [session]);

  const restore = useCallback(async () => {
    setStatus('restoring');
    setStatus(await refreshOrUnavailable(session));
  }, [session]);

  const signIn = useCallback(
    async (tokens: Tokens) => {
      await session.signIn(tokens);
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

/** 取り直す。思わぬ失敗でも起動画面に留まらないよう、確かめられなかった状態（再試行できる）にする。 */
const refreshOrUnavailable = (session: Session): Promise<AuthStatus> =>
  session.refresh().catch(() => 'unavailable' as const);

/** ログインの状態と API クライアント。AuthSessionProvider の中で使う。 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth は AuthSessionProvider の中で使う');
  return context;
}

/** API クライアント（JWT の付与と取り直しを含む）。 */
export function useApi(): ApiClient {
  return useAuth().api;
}
