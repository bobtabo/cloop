/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { vi } from 'vitest';

/** テストの API の接続先。 */
export const BASE = 'https://api.test/api';

/** リクエストに応答を返す処理。 */
export type Handler = (request: Request) => Response | Promise<Response>;

/**
 * JSON の応答を作ります。
 *
 * @param status - ステータスコード
 * @param body - 本文
 * @returns 応答
 */
export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/**
 * パスごとに応答を決める fetch を作ります。
 * 送られたリクエストを記録します。
 *
 * @param routes - 「メソッド パス」ごとの応答
 * @returns fetch と、送られたリクエスト
 */
export function fakeFetch(routes: Record<string, Handler>) {
  const requests: Request[] = [];
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    requests.push(request);
    const path = new URL(request.url).pathname.replace('/api', '');
    const handler = routes[`${request.method} ${path}`];
    if (!handler) return json(404, { message: 'not_found' });
    return handler(request);
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, requests };
}
