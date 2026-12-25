import createClient, { type Client, type Middleware } from 'openapi-fetch';

import type { paths } from '../generated/schema';
import { type ApiError, toApiError } from './errors';
import type { Tokens, TokenStore } from './tokens';

export { describeApiError, type ErrorAction, type ErrorDescription, isRetryable } from './describe';
export { type ApiError, groupFieldErrors, toApiError } from './errors';
export { createIdempotencyKey, IDEMPOTENCY_KEY_HEADER } from './idempotency';
export { type ReadOutcome, readWithRetry, type RetryOptions } from './retry';
export {
  createSession,
  type RefreshResult,
  type Session,
  type SessionOptions,
  type UnauthenticatedEvent,
} from './session';
export { createMemoryTokenStore, type Tokens, type TokenStore } from './tokens';

/** API クライアントの設定。 */
export type ApiClientOptions = {
  /** API の URL（末尾の `/api` まで。例：`https://apis.cloop.com/api`）。 */
  baseUrl: string;
  /**
   * 動かすアプリ（#28）。
   * - `web`：リフレッシュトークンをクッキーで送る（`X-Requested-With` を付ける）。
   *   クッキーを送受信する（`credentials: 'include'`）のは、ログイン・リフレッシュ・ログアウトだけ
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
  /**
   * JWT を取り直す。同時に呼ばれても 1 回にまとめる。成功したら true。
   * 認証を拒否されたときはトークンを消して onUnauthenticated を呼ぶ。通信の失敗・429・5xx ではトークンを残す。
   */
  refresh(): Promise<boolean>;
};

/** リフレッシュの結果。rejected だけがログアウトにつながる。 */
type RefreshOutcome = 'refreshed' | 'rejected' | 'transient';

/** リフレッシュの応答のうち、認証の拒否として扱うステータス（それ以外は一時的な失敗）。 */
const REJECTED_STATUSES = new Set([400, 401, 403]);

/** JWT を付けない操作（ログイン・リフレッシュ）。 */
const PUBLIC_PATHS = new Set(['/auth/login', '/auth/refresh']);

/**
 * Web アプリでクッキー（リフレッシュトークン）を送受信する操作（#28・#29）。
 * ログインはクッキーを受け取り、リフレッシュは送って受け取り、ログアウトは削除される。
 * ほかの API はクッキーを送らない（API はクッキーを使わず、CORS でもクッキーの送信を許可しない）。
 */
export const COOKIE_PATHS: ReadonlySet<string> = new Set(['/auth/login', '/auth/refresh', '/auth/logout']);

type TokenPair = { access_token: string; refresh_token?: unknown };

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value !== '';

const isTokenPair = (value: unknown): value is TokenPair =>
  !!value && typeof value === 'object' && isNonEmptyString((value as TokenPair).access_token);

/**
 * API クライアントを作る（#28・#33）。
 * - JWT を `Authorization: Bearer` で付ける（ログイン・リフレッシュを除く）
 * - `401` を受けたら、リフレッシュの API で JWT を取り直し、元のリクエストを 1 回だけ送り直す。
 *   リフレッシュが認証を拒否されたら、トークンを消して onUnauthenticated を呼ぶ。
 *   通信の失敗・429・5xx のような一時的な失敗では、トークンを残して元の 401 を返す
 * - Web アプリの複数のリクエストが同時に `401` になっても、リフレッシュは 1 回にまとめる（#28）
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const client = createClient<paths>({
    baseUrl,
    fetch: fetchImpl,
  });

  let refreshing: Promise<RefreshOutcome> | null = null;

  const doRefresh = async (): Promise<RefreshOutcome> => {
    const refreshToken = await options.tokenStore.getRefreshToken();
    if (options.platform === 'native' && !refreshToken) {
      return 'rejected';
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
        // 認証の拒否（リフレッシュトークンの失効など）だけをログアウトにする。429・5xx は一時的な失敗として扱う
        return REJECTED_STATUSES.has(response.status) ? 'rejected' : 'transient';
      }
      const body: unknown = await response.json().catch(() => null);
      // 形の誤った応答は、保存しているトークンを上書きせずに一時的な失敗とする。
      // スマホはリフレッシュトークンも置き換わるため、空でない文字列が無ければ受け付けない（Web はクッキーで持つ）
      if (!isTokenPair(body) || (options.platform === 'native' && !isNonEmptyString(body.refresh_token))) {
        return 'transient';
      }
      const tokens: Tokens = {
        accessToken: body.access_token,
        refreshToken: options.platform === 'native' ? (body.refresh_token as string) : null,
      };
      await options.tokenStore.save(tokens);
      return 'refreshed';
    } catch {
      // 通信の失敗はログアウトにしない（電波が戻れば取り直せるため）
      return 'transient';
    }
  };

  const refreshOnce = (): Promise<RefreshOutcome> => {
    refreshing ??= doRefresh().finally(() => {
      refreshing = null;
    });
    return refreshing;
  };

  const logout = async (): Promise<void> => {
    await options.tokenStore.clear();
    options.onUnauthenticated?.();
  };

  const refresh = async (): Promise<boolean> => {
    const outcome = await refreshOnce();
    if (outcome === 'rejected') {
      await logout();
    }
    return outcome === 'refreshed';
  };

  // 送り直しのため、送る前のリクエストを複製して持っておく
  const pending = new Map<string, Request>();

  const auth: Middleware = {
    async onRequest({ request: original, schemaPath, id }) {
      const request =
        options.platform === 'web' && COOKIE_PATHS.has(schemaPath)
          ? new Request(original, { credentials: 'include' })
          : original;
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
      // 送ったあとにほかのリクエストが JWT を取り直していれば、取り直さずにその JWT で送り直す
      const sent = original.headers.get('Authorization');
      const current = await options.tokenStore.getAccessToken();
      const outcome = current && `Bearer ${current}` !== sent ? 'refreshed' : await refreshOnce();
      if (outcome !== 'refreshed') {
        // 一時的な失敗ならトークンを残し、元の 401 をそのまま返す（次の操作でまた取り直す）
        if (outcome === 'rejected') {
          await logout();
        }
        return response;
      }
      const token = await options.tokenStore.getAccessToken();
      const retry = new Request(original);
      if (token) {
        retry.headers.set('Authorization', `Bearer ${token}`);
      }
      const retried = await fetchImpl(retry);
      if (retried.status === 401) {
        await logout();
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
