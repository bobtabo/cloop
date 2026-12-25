import { createApiClient, createMemoryTokenStore, type ApiClient, type TokenStore } from '@cloop/api';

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
  fetch?: typeof globalThis.fetch;
  tokenStore?: TokenStore;
};

export type Session = {
  api: ApiClient;
  /** ログインが切れたときに呼ぶ関数を登録する。戻り値で登録を外す */
  subscribe: (listener: (event: UnauthenticatedEvent) => void) => () => void;
  /** クッキーで JWT を取り直す */
  refresh: () => Promise<RefreshResult>;
  /** ログインの API が返した JWT を持つ */
  signIn: (accessToken: string) => Promise<void>;
  /** ログアウトする。API の失敗にかかわらず、この端末の JWT は捨てる（#28） */
  signOut: () => Promise<void>;
};

/**
 * Web アプリのログインのセッション（#28）。API クライアントと JWT の保存先を持つ。
 * JWT はメモリだけに持ち、リフレッシュトークンは HttpOnly のクッキーで持つ。
 */
export function createSession({ baseUrl, fetch, tokenStore }: SessionOptions): Session {
  const store = tokenStore ?? createMemoryTokenStore();
  const listeners = new Set<(event: UnauthenticatedEvent) => void>();
  // 開いたときの取り直し・ログアウトの最中は、案内を出さない
  let quiet = 0;
  // 取り直しが拒否されたか（一時的な失敗と分けるため）
  let rejected = false;

  const api = createApiClient({
    baseUrl,
    platform: 'web',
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
    async signIn(accessToken) {
      await store.save({ accessToken, refreshToken: null });
    },
    signOut: () =>
      whileQuiet(async () => {
        try {
          // 失敗しても端末のトークンは捨てる。クッキーのリフレッシュトークンは期限で使えなくなる（#28）
          await api.POST('/auth/logout', {}).catch(() => undefined);
        } finally {
          await store.clear();
        }
      }),
  };
}
