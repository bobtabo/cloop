/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createApiClient, type ApiClient } from './client';
import { type Credentials, createMemoryTokenStore, type TokenStore } from './tokens';

/**
 * 開いたときの確認の結果。
 * unavailable は通信の失敗・5xx などで、ログインしているかを確かめられなかったとき。
 */
export type RestoreResult = 'authenticated' | 'unauthenticated' | 'unavailable';

/**
 * ログインが切れたときの知らせ。
 * - expired：使っている途中でログインが切れた（案内を出す）
 * - silent：開いたときの確認・ログアウトの最中（ログインしていないのが当然のため、案内を出さない）
 */
export type UnauthenticatedEvent = 'expired' | 'silent';

export type SessionOptions = {
  baseUrl: string;
  /** 動かすアプリ（createApiClient の platform と同じ） */
  platform: 'web' | 'native';
  /**
   * スマホアプリのユーザー ID と JWT の保存先。
   * 省略するとメモリだけに持つ
   */
  tokenStore?: TokenStore;
  fetch?: typeof globalThis.fetch;
};

export type Session = {
  api: ApiClient;
  /**
   * ログインが切れたときに呼ぶ関数を登録する。
   * 戻り値で登録を外す
   */
  subscribe: (listener: (event: UnauthenticatedEvent) => void) => () => void;
  /** 開いたときに、ログインしているかを確かめる（`GET /auth/me`） */
  restore: () => Promise<RestoreResult>;
  /** ログインの API が返したユーザー ID と JWT を持つ（スマホだけ、Web はクッキーで持つため null） */
  signIn: (credentials: Credentials | null) => Promise<void>;
  /**
   * ログアウトする。
   * API の失敗にかかわらず、この端末のユーザー ID と JWT は捨てる
   */
  signOut: () => Promise<void>;
};

/**
 * ログインのセッションを作ります。
 * API クライアントとトークンの保存先を持ち、ログインの状態の変わり目を知らせます。
 * 画面の状態（React など）はアプリ側で持ち、subscribe・restore の結果に合わせて変えます。
 * - Web：ログイン状態は HttpOnly のクッキーで持ちます（JavaScript からは読めません）
 * - スマホ：ユーザー ID と JWT の組を、端末の安全な保存領域（tokenStore）に持ちます
 * ログイン状態はログアウト・退会・期限切れまで続き、取り直し（リフレッシュ）はしません。
 *
 * @param options - 接続先・プラットフォーム・fetch・トークンの保存先
 * @returns セッション
 */
export function createSession({ baseUrl, platform, fetch, tokenStore }: SessionOptions): Session {
  const store = tokenStore ?? createMemoryTokenStore();
  const listeners = new Set<(event: UnauthenticatedEvent) => void>();
  // 開いたときの確認・ログアウトの最中は、案内を出さない
  let quiet = 0;

  const api = createApiClient({
    baseUrl,
    platform,
    tokenStore: store,
    fetch,
    onUnauthenticated: () => {
      const event: UnauthenticatedEvent = quiet === 0 ? 'expired' : 'silent';
      for (const listener of listeners) listener(event);
    },
  });

  const whileQuiet = async <T>(task: () => Promise<T>): Promise<T> => {
    quiet++;
    try {
      return await task();
    } finally {
      quiet--;
    }
  };

  return {
    api,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    restore: () =>
      whileQuiet(async () => {
        if (platform === 'native') {
          let credentials: Credentials | null;
          try {
            credentials = await store.get();
          } catch {
            // 保存領域を読めない（端末のロック中など）ときは、組を捨てずに確かめられなかったとする
            return 'unavailable';
          }
          if (!credentials) return 'unauthenticated';
        }
        try {
          const { response } = await api.GET('/auth/me');
          if (response.ok) return 'authenticated';
          return response.status === 401 ? 'unauthenticated' : 'unavailable';
        } catch {
          // 通信の失敗はログアウトにしない（電波が戻れば確かめられるため）
          return 'unavailable';
        }
      }),
    async signIn(credentials) {
      if (platform === 'native' && credentials) await store.save(credentials);
    },
    signOut: () =>
      whileQuiet(async () => {
        try {
          // 失敗しても端末の組は捨てる
          await api.POST('/auth/logout').catch(() => undefined);
        } finally {
          await store.clear();
        }
      }),
  };
}
