/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Page, Route } from '@playwright/test';

/**
 * API の応答の差し替え（#52）。
 * バックエンドを起動せず、OpenAPI に沿った決まった応答を返す。
 */
export type ApiHandler = (route: Route) => Promise<void> | void;

export type MockApiOptions = {
  /** ログイン済みから始める（ソーシャルログインの画面は通らない、#52） */
  loggedIn?: boolean;
  /** 操作ごとの応答の上書き（キーは「メソッド パス」、例：GET /auth/me） */
  handlers?: Record<string, ApiHandler>;
};

/** ログイン中のユーザー（GET /auth/me の応答）。 */
export const ME = { login_provider: 'google', avatar_url: null };

/** 利用設定（GET /settings）の既定の応答。 */
export const SETTINGS = { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 1 };

/** プロバイダーの連携状態（GET /providers）の既定の応答。 */
export const PROVIDERS = {
  data: [
    { provider: 'google', linked: true, is_current: true, linked_at: '2026-12-01T00:00:00Z' },
    { provider: 'line', linked: false, is_current: false, linked_at: null },
    { provider: 'amazon', linked: false, is_current: false, linked_at: null },
  ],
};

/**
 * JSON の応答を返します。
 *
 * @param route - 差し替える呼び出し
 * @param status - HTTP のステータス
 * @param body - 応答の本文
 * @returns 応答し終わったら解決する Promise
 */
export const json = (route: Route, status: number, body: unknown) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

/**
 * API の呼び出しを記録しながら差し替えます。
 * 差し替えの無い操作は 404 にし、呼ばれたことを記録に残します。
 *
 * @param page - Playwright のページ
 * @param options - ログインしているか・操作ごとの差し替え
 * @returns 呼び出しの記録
 */
export async function mockApi(page: Page, { loggedIn = true, handlers = {} }: MockApiOptions = {}) {
  const calls: string[] = [];
  const defaults: Record<string, ApiHandler> = {
    'GET /auth/me': (route) => (loggedIn ? json(route, 200, ME) : json(route, 401, { message: 'unauthenticated' })),
    'POST /auth/logout': (route) => json(route, 200, { message: 'SUCCESS' }),
    'GET /settings': (route) =>
      loggedIn ? json(route, 200, SETTINGS) : json(route, 401, { message: 'unauthenticated' }),
    'GET /providers': (route) =>
      loggedIn ? json(route, 200, PROVIDERS) : json(route, 401, { message: 'unauthenticated' }),
  };
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const key = `${request.method()} ${new URL(request.url()).pathname.replace(/^\/api/, '')}`;
    calls.push(key);
    const handler = handlers[key] ?? defaults[key];
    if (handler) await handler(route);
    else await json(route, 404, { message: 'not_found' });
  });
  return { calls };
}
