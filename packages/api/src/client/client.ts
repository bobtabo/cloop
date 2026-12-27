/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import createClient, { type Client, type Middleware } from 'openapi-fetch';

import type { paths } from '../generated/schema';
import { type ApiError, toApiError } from './errors';
import { createMemoryTokenStore, type TokenStore } from './tokens';

/** API クライアントの設定。 */
export type ApiClientOptions = {
  /** API の URL（末尾の `/api` まで。例：`https://apis.cloop.com/api`）。 */
  baseUrl: string;
  /**
   * 動かすアプリ。
   * - `web`：ログイン状態を HttpOnly のクッキーで送る（`credentials: 'include'`。CSRF 対策の `X-Requested-With` を付ける）
   * - `native`：保存した JWT を `Authorization: Bearer` で、ユーザー ID を `X-User-Id` で送る
   */
  platform: 'web' | 'native';
  /** スマホアプリのユーザー ID と JWT の保存先（Web アプリは使わない）。 */
  tokenStore?: TokenStore;
  /** ログイン状態がなくなり（ログアウト・退会・期限切れ）、ログインし直す必要があるとき。 */
  onUnauthenticated?: () => void;
  /** fetch の差し替え（テスト用）。 */
  fetch?: typeof globalThis.fetch;
};

/** 型付きの API クライアント（openapi-fetch）。 */
export type ApiClient = Client<paths>;

/** ログイン状態を送らない操作。 */
const PUBLIC_PATHS: ReadonlySet<string> = new Set(['/auth/login']);

/**
 * API クライアントを作ります。
 *
 * - Web はすべてのリクエストでクッキーを送り、スマホはユーザー ID と JWT の組を付けます（ログインを除く）
 * - `401` を受けたら、保存した組を消して onUnauthenticated を呼びます（取り直しはしません。ログインし直します）
 *
 * @param options - 接続先・プラットフォーム・fetch・トークンの保存先・未認証のときの処理
 * @returns API クライアント
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const tokenStore = options.tokenStore ?? createMemoryTokenStore();
  const client = createClient<paths>({ baseUrl: options.baseUrl.replace(/\/+$/, ''), fetch: fetchImpl });

  const auth: Middleware = {
    async onRequest({ request: original, schemaPath }) {
      if (options.platform === 'web') {
        const request = new Request(original, { credentials: 'include' });
        request.headers.set('X-Requested-With', 'XMLHttpRequest');
        return request;
      }
      if (PUBLIC_PATHS.has(schemaPath)) return original;
      const credentials = await tokenStore.get();
      if (credentials) {
        original.headers.set('Authorization', `Bearer ${credentials.accessToken}`);
        original.headers.set('X-User-Id', String(credentials.userId));
      }
      return original;
    },
    async onResponse({ response, schemaPath }) {
      if (response.status === 401 && !PUBLIC_PATHS.has(schemaPath)) {
        await tokenStore.clear();
        options.onUnauthenticated?.();
      }
      return response;
    },
  };
  client.use(auth);
  return client;
}

/**
 * openapi-fetch の結果のエラー（`{ error, response }`）を ApiError にします。
 *
 * @param result - openapi-fetch の結果
 * @returns API のエラー
 */
export function apiErrorOf(result: { error?: unknown; response: Response }): ApiError {
  return toApiError(result.response.status, result.error);
}

/**
 * 通信できなかったとき（fetch が例外を投げたとき）の ApiError を作ります。
 *
 * @returns API のエラー
 */
export const networkError = (): ApiError => toApiError(0, undefined);
