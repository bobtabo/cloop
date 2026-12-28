/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** テストで API の呼び出し先にする URL。 */
export const BASE = 'https://api.test/api';

/** 1 つの操作の応答を決める関数。 */
export type Handler = (request: Request) => Response | Promise<Response>;

/**
 * JSON の応答を作ります。
 *
 * @param status - HTTP のステータス
 * @param body - 応答の本文
 * @returns 応答
 */
export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/**
 * 「メソッド パス」ごとに応答を決める fetch を作ります。
 * 送られたリクエストを記録します。
 *
 * @param routes - 「メソッド パス」ごとの応答
 * @returns fetch と、送られたリクエスト・その絞り込み
 */
export function fakeFetch(routes: Record<string, Handler>) {
  const requests: Request[] = [];
  const fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    requests.push(request.clone());
    const handler = routes[`${request.method} ${new URL(request.url).pathname.replace('/api', '')}`];
    return handler ? handler(request) : json(404, { message: 'not_found' });
  });
  const sent = (method: string, path: string) =>
    requests.filter((request) => request.method === method && new URL(request.url).pathname === `/api${path}`);
  return { fetch: fetch as unknown as typeof globalThis.fetch, requests, sent };
}

/**
 * 認可画面が、受け取った state と認可コードを付けてアプリへ戻ったことにします。
 *
 * @param code - 戻す認可コード
 * @returns openAuthSessionAsync の差し替え
 */
export const returnWithCode =
  (code = 'code-1') =>
  async (url: string, redirectUri: string) => {
    const state = new URL(url).searchParams.get('state') ?? '';
    const query = `code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
    return { type: 'success' as const, url: `${redirectUri}${redirectUri.includes('?') ? '&' : '?'}${query}` };
  };
