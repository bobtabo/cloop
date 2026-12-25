import { createApiClient, type ApiClient } from './client';
import { createMemoryTokenStore, type Tokens, type TokenStore } from './tokens';

/** 取り直しの結果。unavailable は通信の失敗・5xx などで、ログインしているかを確かめられなかったとき。 */
export type RefreshResult = 'authenticated' | 'unauthenticated' | 'unavailable';

/**
 * ログインが切れたときの知らせ。
 * - expired：使っている途中でログインが切れた（案内を出す）
 * - silent：開いたときの取り直し・ログアウトの最中（ログインしていないのが当然のため、案内を出さない）
 */
export type UnauthenticatedEvent = 'expired' | 'silent';

export type SessionOptions = {
  baseUrl: string;
  /** 動かすアプリ（createApiClient の platform と同じ） */
  platform: 'web' | 'native';
  /** トークンの保存先。省略するとメモリだけに持つ（Web アプリの JWT） */
  tokenStore?: TokenStore;
  fetch?: typeof globalThis.fetch;
};

export type Session = {
  api: ApiClient;
  /** ログインが切れたときに呼ぶ関数を登録する。戻り値で登録を外す */
  subscribe: (listener: (event: UnauthenticatedEvent) => void) => () => void;
  /** リフレッシュトークンで JWT を取り直す（Web はクッキー、スマホは保存したリフレッシュトークン） */
  refresh: () => Promise<RefreshResult>;
  /** ログインの API が返したトークンを持つ（Web はリフレッシュトークンをクッキーで持つため null） */
  signIn: (tokens: Tokens) => Promise<void>;
  /** ログアウトする。API の失敗にかかわらず、この端末の JWT は捨てる（#28） */
  signOut: () => Promise<void>;
};

/**
 * ログインのセッション（#28）。API クライアントとトークンの保存先を持ち、ログインの状態の変わり目を知らせる。
 * 画面の状態（React など）はアプリ側で持ち、subscribe・refresh の結果に合わせて変える。
 * - Web：JWT はメモリだけに持ち、リフレッシュトークンは HttpOnly のクッキーで持つ
 * - スマホ：JWT とリフレッシュトークンを、端末の安全な保存領域（tokenStore）に持つ
 */
export function createSession({ baseUrl, platform, fetch, tokenStore }: SessionOptions): Session {
  const store = tokenStore ?? createMemoryTokenStore();
  const listeners = new Set<(event: UnauthenticatedEvent) => void>();
  // 開いたときの取り直し・ログアウトの最中は、案内を出さない
  let quiet = 0;
  // 取り直しが拒否されたか（一時的な失敗と分けるため）
  let rejected = false;

  const api = createApiClient({
    baseUrl,
    platform,
    tokenStore: store,
    fetch,
    onUnauthenticated: () => {
      rejected = true;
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
    refresh: () =>
      whileQuiet(async () => {
        rejected = false;
        const refreshed = await api.refresh();
        if (refreshed) return 'authenticated';
        return rejected ? 'unauthenticated' : 'unavailable';
      }),
    async signIn(tokens) {
      await store.save({
        accessToken: tokens.accessToken,
        refreshToken: platform === 'native' ? tokens.refreshToken : null,
      });
    },
    signOut: () =>
      whileQuiet(async () => {
        try {
          // 失敗しても端末のトークンは捨てる。無効にできなかったリフレッシュトークンは期限で使えなくなる（#28）
          // スマホはリフレッシュトークンを本文で送り、Web はクッキーで送る
          const refreshToken = platform === 'native' ? await store.getRefreshToken() : null;
          await api
            .POST('/auth/logout', { body: refreshToken ? { refresh_token: refreshToken } : {} })
            .catch(() => undefined);
        } finally {
          await store.clear();
        }
      }),
  };
}
