import createClient, { type Client, type Middleware } from 'openapi-fetch';

import type { paths } from '../generated/schema';
import { type ApiError, toApiError } from './errors';
import type { Tokens, TokenStore } from './tokens';

export { type ApiError, groupFieldErrors, toApiError } from './errors';
export { createIdempotencyKey, IDEMPOTENCY_KEY_HEADER } from './idempotency';
export { createMemoryTokenStore, type Tokens, type TokenStore } from './tokens';

/** API クライアントの設定。 */
export type ApiClientOptions = {
  /** API の URL（末尾の `/api` まで。例：`https://apis.cloop.com/api`）。 */
  baseUrl: string;
  /**
   * 動かすアプリ（#28）。
   * - `web`：リフレッシュトークンをクッキーで送る（`credentials: 'include'` と `X-Requested-With`）
   * - `native`：リフレッシュトークンを本文で送る
   */
  platform: 'web' | 'native';
  tokenStore: TokenStore;
  /** リフレッシュにも失敗し、ログインし直す必要があるとき（ログイン画面に戻すなど）。 */
  onUnauthenticated?: () => void;
  /** fetch の差し替え（テスト用）。 */
  fetch?: typeof globalThis.fetch;
};

/** 型付きの API クライアント（openapi-fetch）に、トークンの取り直しを足したもの。 */
export type ApiClient = Client<paths> & {
  /** JWT を取り直す。同時に呼ばれても 1 回にまとめる。成功したら true。 */
  refresh(): Promise<boolean>;
};

/** JWT を付けない操作（ログイン・リフレッシュ）。 */
const PUBLIC_PATHS = new Set(['/auth/login', '/auth/refresh']);

type TokenPair = { access_token: string; refresh_token?: string | null };

const isTokenPair = (value: unknown): value is TokenPair =>
  !!value && typeof value === 'object' && typeof (value as TokenPair).access_token === 'string';

/**
 * API クライアントを作る（#28・#33）。
 * - JWT を `Authorization: Bearer` で付ける（ログイン・リフレッシュを除く）
 * - `401` を受けたら、リフレッシュの API で JWT を取り直し、元のリクエストを 1 回だけ送り直す。
 *   リフレッシュも失敗したら、トークンを消して onUnauthenticated を呼ぶ
 * - Web アプリの複数のリクエストが同時に `401` になっても、リフレッシュは 1 回にまとめる（#28）
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const client = createClient<paths>({
    baseUrl,
    fetch: fetchImpl,
    ...(options.platform === 'web' ? { credentials: 'include' as const } : {}),
  });

  let refreshing: Promise<boolean> | null = null;

  const doRefresh = async (): Promise<boolean> => {
    const refreshToken = await options.tokenStore.getRefreshToken();
    if (options.platform === 'native' && !refreshToken) {
      return false;
    }
    try {
      const response = await fetchImpl(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(options.platform === 'web' ? { 'X-Requested-With': 'XMLHttpRequest' } : {}),
        },
        body: JSON.stringify(options.platform === 'native' ? { refresh_token: refreshToken } : {}),
        ...(options.platform === 'web' ? { credentials: 'include' as const } : {}),
      });
      if (!response.ok) {
        return false;
      }
      const body: unknown = await response.json();
      if (!isTokenPair(body)) {
        return false;
      }
      const tokens: Tokens = {
        accessToken: body.access_token,
        refreshToken: options.platform === 'native' ? (body.refresh_token ?? null) : null,
      };
      await options.tokenStore.save(tokens);
      return true;
    } catch {
      // 通信の失敗はログアウトにしない（電波が戻れば取り直せるため）
      return false;
    }
  };

  const refresh = (): Promise<boolean> => {
    refreshing ??= doRefresh().finally(() => {
      refreshing = null;
    });
    return refreshing;
  };

  // 送り直しのため、送る前のリクエストを複製して持っておく
  const pending = new Map<string, Request>();

  const auth: Middleware = {
    async onRequest({ request, schemaPath, id }) {
      if (PUBLIC_PATHS.has(schemaPath)) {
        return request;
      }
      const token = await options.tokenStore.getAccessToken();
      if (token) {
        request.headers.set('Authorization', `Bearer ${token}`);
      }
      pending.set(id, request.clone());
      return request;
    },
    async onResponse({ response, schemaPath, id }) {
      const original = pending.get(id);
      pending.delete(id);
      if (response.status !== 401 || PUBLIC_PATHS.has(schemaPath) || !original) {
        return response;
      }
      if (!(await refresh())) {
        await options.tokenStore.clear();
        options.onUnauthenticated?.();
        return response;
      }
      const token = await options.tokenStore.getAccessToken();
      const retry = new Request(original);
      if (token) {
        retry.headers.set('Authorization', `Bearer ${token}`);
      }
      const retried = await fetchImpl(retry);
      if (retried.status === 401) {
        await options.tokenStore.clear();
        options.onUnauthenticated?.();
      }
      return retried;
    },
    onError({ id }) {
      pending.delete(id);
    },
  };
  client.use(auth);

  return Object.assign(client, { refresh });
}

/** openapi-fetch の結果のエラー（`{ error, response }`）を ApiError にする。 */
export function apiErrorOf(result: { error?: unknown; response: Response }): ApiError {
  return toApiError(result.response.status, result.error);
}

/** 通信できなかったとき（fetch が例外を投げたとき）の ApiError。 */
export const networkError = (): ApiError => toApiError(0, undefined);
