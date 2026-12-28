/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createSession, type ApiClient, type Credentials, type Session, type TokenStore } from '@cloop/api';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { apiBaseUrl, createApiFetch } from '@/shared/api/config';

import { createSecureTokenStore } from '../api/secureTokenStore';

/**
 * ログインの状態（#28）。
 * - restoring：起動したときに、保存した JWT のログイン状態を確かめている
 * - authenticated：ログイン中
 * - unauthenticated：ログインしていない、またはログインが切れた
 * - unavailable：通信の失敗などで、ログインしているかを確かめられなかった（再試行できる）
 */
export type AuthStatus = 'restoring' | 'authenticated' | 'unauthenticated' | 'unavailable';

/** ログインが切れてログイン画面に戻したときの案内（#41）。 */
export const SESSION_EXPIRED_MESSAGE = 'もう一度ログインしてください';

export type AuthContextValue = {
  status: AuthStatus;
  /**
   * 使っている途中でログインが切れたときの案内。
   * 出したら clearNotice で消す
   */
  notice: string | null;
  clearNotice: () => void;
  api: ApiClient;
  /** ログインの API（POST /auth/login）が返したユーザー ID と JWT を保存し、ログイン中にする */
  signIn: (credentials: Credentials) => Promise<void>;
  /**
   * ログアウトする。
   * API の失敗にかかわらず、端末のユーザー ID と JWT は消す（#28）
   */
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
 * API クライアントとログインの状態を持つコンポーネントです（#17・#28）。
 * JWT は端末の安全な保存領域に持ち、起動したらログイン状態を確かめて戻します。
 * API が 401 を返したら（ログアウト・退会・期限切れ）、ログインしていない状態にして案内を出します。
 *
 * @param props - 中に表示する画面・接続先・fetch・トークンの保存先
 * @returns 描画する要素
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

  // ログインが切れたら、ログインしていない状態にする、使っている途中で切れたときだけ案内を出す
  useEffect(
    () =>
      session.subscribe((event) => {
        if (event === 'expired') setNotice(SESSION_EXPIRED_MESSAGE);
        setStatus('unauthenticated');
      }),
    [session],
  );

  // 起動したときは、はじめから restoring のため、状態を変えずに確かめる
  useEffect(() => {
    void restoreOrUnavailable(session).then(setStatus);
  }, [session]);

  /** 保存したセッションから、ログインの状態を戻します。 */
  const restore = useCallback(async () => {
    setStatus('restoring');
    setStatus(await restoreOrUnavailable(session));
  }, [session]);

  const signIn = useCallback(
    async (credentials: Credentials) => {
      await session.signIn(credentials);
      setNotice(null);
      setStatus('authenticated');
    },
    [session],
  );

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
 * 保存したログイン状態を確かめます。
 * 思わぬ失敗でも起動画面に留まらないよう、確かめられなかった状態（再試行できる）にします。
 *
 * @param session - ログインのセッション
 * @returns ログインの状態
 */
const restoreOrUnavailable = (session: Session): Promise<AuthStatus> =>
  session.restore().catch(() => 'unavailable' as const);

/**
 * ログインの状態と API クライアントを返します。
 * AuthSessionProvider の中で使います。
 *
 * @returns ログインの状態と API クライアント
 * @throws Error AuthSessionProvider の外で使ったとき
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth は AuthSessionProvider の中で使う');
  return context;
}

/**
 * API クライアント（保存した JWT を付ける）を返します。
 *
 * @returns API クライアント
 */
export function useApi(): ApiClient {
  return useAuth().api;
}
